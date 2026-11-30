-- Historical exam documents and immutable answer-key versions.
-- Stores provenance and structure; does not import or redistribute exam PDFs.

CREATE TABLE public.exam_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contest_code text NOT NULL,
  contest_name text NOT NULL,
  board text NOT NULL,
  exam_year integer NOT NULL CHECK (exam_year BETWEEN 1900 AND 2200),
  edital_code text,
  phase text NOT NULL DEFAULT 'prova_objetiva',
  session_label text NOT NULL DEFAULT 'prova_padrao',
  session_date date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (contest_code, exam_year, phase, session_label)
);

CREATE TABLE public.exam_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_session_id uuid NOT NULL REFERENCES public.exam_sessions(id) ON DELETE CASCADE,
  document_kind text NOT NULL CHECK (document_kind IN (
    'question_booklet', 'answer_key_preliminary', 'answer_key_final',
    'answer_key_rectified', 'notice', 'other'
  )),
  booklet_code text NOT NULL DEFAULT 'A',
  version_number integer NOT NULL DEFAULT 1 CHECK (version_number > 0),
  title text NOT NULL,
  source_url text NOT NULL CHECK (source_url ~ '^https?://'),
  storage_path text,
  mime_type text,
  sha256 text CHECK (sha256 IS NULL OR sha256 ~ '^[0-9a-fA-F]{64}$'),
  rights_status text NOT NULL CHECK (rights_status IN (
    'public_domain', 'licensed', 'reference_only', 'permission_pending', 'restricted'
  )),
  rights_evidence text NOT NULL,
  license_name text,
  publication_status text NOT NULL DEFAULT 'registered' CHECK (publication_status IN (
    'registered', 'reviewed', 'published', 'rejected'
  )),
  source_published_at timestamptz,
  retrieved_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (exam_session_id, document_kind, booklet_code, version_number),
  CHECK (rights_status <> 'licensed' OR NULLIF(btrim(license_name), '') IS NOT NULL),
  CHECK (rights_status NOT IN ('permission_pending', 'restricted', 'reference_only') OR storage_path IS NULL)
);

CREATE TABLE public.exam_document_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES public.exam_documents(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.practice_questions(id) ON DELETE RESTRICT,
  item_number integer NOT NULL CHECK (item_number > 0),
  page_number integer CHECK (page_number IS NULL OR page_number > 0),
  booklet_item_label text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_id, item_number),
  UNIQUE (document_id, question_id)
);

CREATE TABLE public.answer_key_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_session_id uuid NOT NULL REFERENCES public.exam_sessions(id) ON DELETE CASCADE,
  booklet_code text NOT NULL DEFAULT 'A',
  version_number integer NOT NULL CHECK (version_number > 0),
  key_status text NOT NULL CHECK (key_status IN ('preliminary', 'final', 'rectified', 'annulled')),
  source_document_id uuid REFERENCES public.exam_documents(id) ON DELETE RESTRICT,
  is_current boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (exam_session_id, booklet_code, version_number)
);

CREATE UNIQUE INDEX answer_key_one_current_per_booklet
  ON public.answer_key_versions(exam_session_id, booklet_code)
  WHERE is_current;

CREATE TABLE public.answer_key_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  answer_key_version_id uuid NOT NULL REFERENCES public.answer_key_versions(id) ON DELETE CASCADE,
  item_number integer NOT NULL CHECK (item_number > 0),
  question_id uuid REFERENCES public.practice_questions(id) ON DELETE RESTRICT,
  answer_value text,
  item_status text NOT NULL DEFAULT 'answered' CHECK (item_status IN ('answered', 'annulled', 'not_applicable')),
  explanation text,
  source_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (answer_key_version_id, item_number),
  CHECK (
    (item_status = 'answered' AND NULLIF(btrim(answer_value), '') IS NOT NULL)
    OR (item_status IN ('annulled', 'not_applicable') AND answer_value IS NULL)
  )
);

CREATE INDEX exam_sessions_catalog_idx
  ON public.exam_sessions(contest_code, exam_year DESC, status);
CREATE INDEX exam_documents_session_idx
  ON public.exam_documents(exam_session_id, document_kind, publication_status);
CREATE INDEX exam_document_questions_question_idx
  ON public.exam_document_questions(question_id);
CREATE INDEX answer_key_versions_current_idx
  ON public.answer_key_versions(exam_session_id, booklet_code)
  WHERE is_current;
CREATE INDEX answer_key_items_question_idx
  ON public.answer_key_items(question_id);

ALTER TABLE public.exam_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_document_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_key_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_key_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_sessions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_documents TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_document_questions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.answer_key_versions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.answer_key_items TO authenticated;
GRANT ALL ON public.exam_sessions, public.exam_documents, public.exam_document_questions,
  public.answer_key_versions, public.answer_key_items TO service_role;

CREATE POLICY exam_sessions_read_published
  ON public.exam_sessions FOR SELECT TO authenticated
  USING (status = 'published');
CREATE POLICY exam_sessions_editor_all
  ON public.exam_sessions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));

CREATE POLICY exam_documents_read_study_material
  ON public.exam_documents FOR SELECT TO authenticated
  USING (
    publication_status = 'published'
    AND document_kind IN ('question_booklet', 'notice', 'other')
    AND rights_status IN ('public_domain', 'licensed', 'reference_only')
    AND EXISTS (
      SELECT 1 FROM public.exam_sessions s
      WHERE s.id = exam_session_id AND s.status = 'published'
    )
  );
CREATE POLICY exam_documents_editor_all
  ON public.exam_documents FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));

CREATE POLICY exam_document_questions_read_published
  ON public.exam_document_questions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.exam_documents d
      JOIN public.exam_sessions s ON s.id = d.exam_session_id
      WHERE d.id = document_id
        AND d.document_kind = 'question_booklet'
        AND d.publication_status = 'published'
        AND s.status = 'published'
    )
    AND EXISTS (
      SELECT 1 FROM public.practice_questions q
      WHERE q.id = question_id AND q.editorial_status = 'published'
    )
  );
CREATE POLICY exam_document_questions_editor_all
  ON public.exam_document_questions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));

-- Candidate access to answer keys must use a dedicated post-attempt RPC.
CREATE POLICY answer_key_versions_editor_all
  ON public.answer_key_versions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));
CREATE POLICY answer_key_items_editor_all
  ON public.answer_key_items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));



CREATE OR REPLACE FUNCTION public.enforce_exam_session_publication()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $prf$
BEGIN
  IF NEW.status = 'published' AND (NEW.reviewed_by IS NULL OR NEW.reviewed_at IS NULL) THEN
    RAISE EXCEPTION 'A publicação da prova exige revisão editorial registrada.';
  END IF;
  RETURN NEW;
END;
$prf$;

CREATE TRIGGER enforce_exam_session_publication
  BEFORE INSERT OR UPDATE ON public.exam_sessions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_exam_session_publication();

CREATE OR REPLACE FUNCTION public.enforce_exam_document_publication()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $prf$
BEGIN
  IF NEW.publication_status = 'published' THEN
    IF NEW.reviewed_by IS NULL OR NEW.reviewed_at IS NULL THEN
      RAISE EXCEPTION 'A publicação do documento exige revisão editorial registrada.';
    END IF;
    IF NEW.rights_status NOT IN ('public_domain', 'licensed', 'reference_only') THEN
      RAISE EXCEPTION 'Documento sem situação de direitos liberada para publicação.';
    END IF;
    IF NEW.rights_status = 'licensed' AND NULLIF(btrim(NEW.license_name), '') IS NULL THEN
      RAISE EXCEPTION 'Documento licenciado exige identificação da licença.';
    END IF;
    IF NEW.rights_status = 'reference_only' AND NEW.storage_path IS NOT NULL THEN
      RAISE EXCEPTION 'Documento apenas referencial não pode ser hospedado.';
    END IF;
  END IF;
  RETURN NEW;
END;
$prf$;

CREATE TRIGGER enforce_exam_document_publication
  BEFORE INSERT OR UPDATE ON public.exam_documents
  FOR EACH ROW EXECUTE FUNCTION public.enforce_exam_document_publication();

CREATE OR REPLACE FUNCTION public.enforce_answer_key_version_review()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $prf$
DECLARE source_kind text;
DECLARE source_session_id uuid;
DECLARE source_booklet_code text;
DECLARE source_publication_status text;
DECLARE source_rights_status text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.reviewed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Versões de gabarito revisadas são imutáveis; crie uma nova versão.';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.reviewed_at IS NOT NULL THEN
    IF (to_jsonb(NEW) - 'is_current') IS DISTINCT FROM (to_jsonb(OLD) - 'is_current') THEN
      RAISE EXCEPTION 'Versões de gabarito revisadas são imutáveis; crie uma nova versão.';
    END IF;
  END IF;

  IF NEW.is_current OR NEW.reviewed_at IS NOT NULL THEN
    IF NEW.source_document_id IS NULL OR NEW.reviewed_by IS NULL OR NEW.reviewed_at IS NULL THEN
      RAISE EXCEPTION 'A versão vigente exige documento-fonte e revisão editorial registrada.';
    END IF;
    SELECT document_kind, exam_session_id, booklet_code, publication_status, rights_status
      INTO source_kind, source_session_id, source_booklet_code, source_publication_status, source_rights_status
    FROM public.exam_documents WHERE id = NEW.source_document_id;
    IF source_kind NOT IN ('answer_key_preliminary', 'answer_key_final', 'answer_key_rectified')
      OR source_session_id IS DISTINCT FROM NEW.exam_session_id
      OR source_booklet_code IS DISTINCT FROM NEW.booklet_code
      OR source_publication_status NOT IN ('reviewed', 'published')
      OR source_rights_status NOT IN ('public_domain', 'licensed', 'reference_only') THEN
      RAISE EXCEPTION 'O documento-fonte deve ser um gabarito revisado do mesmo concurso e caderno.';
    END IF;
  END IF;
  RETURN NEW;
END;
$prf$;

CREATE TRIGGER enforce_answer_key_version_review
  BEFORE INSERT OR UPDATE OR DELETE ON public.answer_key_versions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_answer_key_version_review();

CREATE OR REPLACE FUNCTION public.protect_reviewed_answer_key_items()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $prf$
DECLARE version_reviewed_at timestamptz;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    SELECT reviewed_at INTO version_reviewed_at
    FROM public.answer_key_versions
    WHERE id = OLD.answer_key_version_id;
    IF version_reviewed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Itens de gabarito revisado são imutáveis; crie uma nova versão.';
    END IF;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    SELECT reviewed_at INTO version_reviewed_at
    FROM public.answer_key_versions
    WHERE id = NEW.answer_key_version_id;
    IF version_reviewed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Itens de gabarito revisado são imutáveis; crie uma nova versão.';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$prf$;

CREATE TRIGGER protect_reviewed_answer_key_items
  BEFORE INSERT OR UPDATE OR DELETE ON public.answer_key_items
  FOR EACH ROW EXECUTE FUNCTION public.protect_reviewed_answer_key_items();

CREATE TRIGGER update_exam_sessions_updated_at
  BEFORE UPDATE ON public.exam_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_exam_documents_updated_at
  BEFORE UPDATE ON public.exam_documents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
