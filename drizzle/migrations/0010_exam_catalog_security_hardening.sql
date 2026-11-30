-- Incremental hardening for the historical exam catalog introduced in 0009.
-- Keep 0009 immutable: this migration adds validation, publication gates and history protection.

ALTER TABLE public.exam_documents
  ADD CONSTRAINT exam_documents_source_url_http_check
    CHECK (source_url ~ '^https?://'),
  ADD CONSTRAINT exam_documents_rights_evidence_nonblank_check
    CHECK (NULLIF(btrim(rights_evidence), '') IS NOT NULL),
  ADD CONSTRAINT exam_documents_reference_only_no_storage_check
    CHECK (rights_status <> 'reference_only' OR storage_path IS NULL);

DROP POLICY IF EXISTS exam_document_questions_read_published
  ON public.exam_document_questions;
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
      SELECT 1
      FROM public.practice_questions q
      WHERE q.id = question_id
        AND q.editorial_status = 'published'
    )
  );

CREATE OR REPLACE FUNCTION public.enforce_exam_session_publication()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $prf$
BEGIN
  IF NEW.status = 'published'
    AND (NEW.reviewed_by IS NULL OR NEW.reviewed_at IS NULL) THEN
    RAISE EXCEPTION 'A publicação da prova exige revisão editorial registrada.';
  END IF;
  RETURN NEW;
END;
$prf$;

DROP TRIGGER IF EXISTS enforce_exam_session_publication
  ON public.exam_sessions;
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
    IF NULLIF(btrim(NEW.rights_evidence), '') IS NULL THEN
      RAISE EXCEPTION 'A publicação do documento exige evidência de direitos de uso.';
    END IF;
    IF NEW.reviewed_by IS NULL OR NEW.reviewed_at IS NULL THEN
      RAISE EXCEPTION 'A publicação do documento exige revisão editorial registrada.';
    END IF;
    IF NEW.rights_status NOT IN ('public_domain', 'licensed', 'reference_only') THEN
      RAISE EXCEPTION 'Documento sem situação de direitos liberada para publicação.';
    END IF;
    IF NEW.rights_status = 'licensed'
      AND NULLIF(btrim(NEW.license_name), '') IS NULL THEN
      RAISE EXCEPTION 'Documento licenciado exige identificação da licença.';
    END IF;
    IF NEW.rights_status = 'reference_only' AND NEW.storage_path IS NOT NULL THEN
      RAISE EXCEPTION 'Documento apenas referencial não pode ser hospedado.';
    END IF;
  END IF;
  RETURN NEW;
END;
$prf$;

DROP TRIGGER IF EXISTS enforce_exam_document_publication
  ON public.exam_documents;
CREATE TRIGGER enforce_exam_document_publication
  BEFORE INSERT OR UPDATE ON public.exam_documents
  FOR EACH ROW EXECUTE FUNCTION public.enforce_exam_document_publication();

CREATE OR REPLACE FUNCTION public.enforce_answer_key_version_review()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $prf$
DECLARE
  source_kind text;
  source_session_id uuid;
  source_booklet_code text;
  source_publication_status text;
  source_rights_status text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.reviewed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Versões de gabarito revisadas são imutáveis; crie uma nova versão.';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.reviewed_at IS NOT NULL THEN
    IF (to_jsonb(NEW) - 'is_current')
      IS DISTINCT FROM (to_jsonb(OLD) - 'is_current') THEN
      RAISE EXCEPTION 'Versões de gabarito revisadas são imutáveis; crie uma nova versão.';
    END IF;
  END IF;

  IF NEW.is_current OR NEW.reviewed_at IS NOT NULL THEN
    IF NEW.source_document_id IS NULL
      OR NEW.reviewed_by IS NULL
      OR NEW.reviewed_at IS NULL THEN
      RAISE EXCEPTION 'A versão vigente exige documento-fonte e revisão editorial registrada.';
    END IF;

    SELECT document_kind, exam_session_id, booklet_code,
           publication_status, rights_status
      INTO source_kind, source_session_id, source_booklet_code,
           source_publication_status, source_rights_status
    FROM public.exam_documents
    WHERE id = NEW.source_document_id;

    IF source_kind IS NULL
      OR source_session_id IS DISTINCT FROM NEW.exam_session_id
      OR source_booklet_code IS DISTINCT FROM NEW.booklet_code
      OR source_publication_status NOT IN ('reviewed', 'published')
      OR source_rights_status NOT IN ('public_domain', 'licensed', 'reference_only') THEN
      RAISE EXCEPTION 'O documento-fonte deve ser um gabarito revisado do mesmo concurso e caderno.';
    END IF;

    IF (NEW.key_status = 'preliminary' AND source_kind <> 'answer_key_preliminary')
      OR (NEW.key_status = 'final' AND source_kind <> 'answer_key_final')
      OR (NEW.key_status = 'rectified' AND source_kind <> 'answer_key_rectified')
      OR (NEW.key_status = 'annulled' AND source_kind NOT IN ('answer_key_final', 'answer_key_rectified')) THEN
      RAISE EXCEPTION 'O tipo do documento-fonte não corresponde à versão do gabarito.';
    END IF;
  END IF;
  RETURN NEW;
END;
$prf$;

DROP TRIGGER IF EXISTS enforce_answer_key_version_review
  ON public.answer_key_versions;
CREATE TRIGGER enforce_answer_key_version_review
  BEFORE INSERT OR UPDATE OR DELETE ON public.answer_key_versions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_answer_key_version_review();

CREATE OR REPLACE FUNCTION public.protect_reviewed_answer_key_items()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $prf$
DECLARE
  old_version_reviewed_at timestamptz;
  new_version_reviewed_at timestamptz;
  target_session_id uuid;
  target_booklet_code text;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    SELECT reviewed_at INTO old_version_reviewed_at
    FROM public.answer_key_versions
    WHERE id = OLD.answer_key_version_id;

    IF old_version_reviewed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Itens de gabarito revisado são imutáveis; crie uma nova versão.';
    END IF;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    SELECT reviewed_at, exam_session_id, booklet_code
      INTO new_version_reviewed_at, target_session_id, target_booklet_code
    FROM public.answer_key_versions
    WHERE id = NEW.answer_key_version_id;

    IF new_version_reviewed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Itens de gabarito revisado são imutáveis; crie uma nova versão.';
    END IF;

    IF NEW.question_id IS NOT NULL AND NOT EXISTS (
      SELECT 1
      FROM public.exam_document_questions dq
      JOIN public.exam_documents d ON d.id = dq.document_id
      WHERE dq.question_id = NEW.question_id
        AND dq.item_number = NEW.item_number
        AND d.exam_session_id = target_session_id
        AND d.booklet_code = target_booklet_code
        AND d.document_kind = 'question_booklet'
    ) THEN
      RAISE EXCEPTION 'A questão precisa estar associada ao mesmo item do caderno de prova.';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$prf$;

DROP TRIGGER IF EXISTS protect_reviewed_answer_key_items
  ON public.answer_key_items;
CREATE TRIGGER protect_reviewed_answer_key_items
  BEFORE INSERT OR UPDATE OR DELETE ON public.answer_key_items
  FOR EACH ROW EXECUTE FUNCTION public.protect_reviewed_answer_key_items();
