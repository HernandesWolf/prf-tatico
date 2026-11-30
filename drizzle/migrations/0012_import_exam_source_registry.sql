-- Idempotent, editorial-only import of public source metadata.
-- This function never downloads, stores or publishes source files.

CREATE OR REPLACE FUNCTION public.import_exam_source_registry(p_registry jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  v_competition jsonb;
  v_document jsonb;
  v_contest_code text;
  v_contest_name text;
  v_board text;
  v_exam_year integer;
  v_session_date date;
  v_phase text;
  v_session_label text;
  v_document_kind text;
  v_booklet_code text;
  v_version_number integer;
  v_title text;
  v_source_url text;
  v_rights_status text;
  v_rights_evidence text;
  v_session_id uuid;
  v_document_id uuid;
  v_existing_name text;
  v_existing_board text;
  v_existing_date date;
  v_existing_title text;
  v_existing_url text;
  v_existing_rights_status text;
  v_existing_rights_evidence text;
  v_sessions_inserted integer := 0;
  v_documents_inserted integer := 0;
  v_documents_existing integer := 0;
BEGIN
  IF auth.uid() IS NULL
    OR NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator')) THEN
    RAISE EXCEPTION 'A importação do catálogo é restrita à equipe editorial.';
  END IF;

  IF p_registry IS NULL
    OR jsonb_typeof(p_registry->'competitions') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Manifesto inválido: competitions deve ser um array.';
  END IF;

  FOR v_competition IN
    SELECT value FROM jsonb_array_elements(p_registry->'competitions')
  LOOP
    v_contest_code := NULLIF(btrim(v_competition->>'contestCode'), '');
    v_contest_name := NULLIF(btrim(v_competition->>'contestName'), '');
    v_board := NULLIF(btrim(v_competition->>'board'), '');
    v_exam_year := NULLIF(v_competition->>'examYear', '')::integer;
    v_session_date := NULLIF(v_competition->>'applicationDate', '')::date;

    IF v_contest_code IS NULL OR v_contest_name IS NULL OR v_board IS NULL
      OR v_exam_year IS NULL OR v_exam_year NOT BETWEEN 1900 AND 2200
      OR v_session_date IS NULL
      OR jsonb_typeof(v_competition->'documents') IS DISTINCT FROM 'array' THEN
      RAISE EXCEPTION 'Edição de concurso inválida no manifesto.';
    END IF;

    FOR v_document IN
      SELECT value FROM jsonb_array_elements(v_competition->'documents')
    LOOP
      v_document_kind := NULLIF(btrim(v_document->>'documentKind'), '');
      v_booklet_code := NULLIF(btrim(v_document->>'bookletCode'), '');
      v_version_number := NULLIF(v_document->>'versionNumber', '')::integer;
      v_title := NULLIF(btrim(v_document->>'title'), '');
      v_source_url := NULLIF(btrim(v_document->>'sourceUrl'), '');
      v_rights_status := NULLIF(btrim(v_document->>'rightsStatus'), '');
      v_rights_evidence := NULLIF(btrim(v_document->>'rightsEvidence'), '');

      IF v_document_kind IS NULL OR v_document_kind NOT IN (
        'question_booklet', 'answer_key_preliminary', 'answer_key_final',
        'answer_key_rectified', 'notice', 'other'
      ) OR v_booklet_code IS NULL OR v_version_number IS NULL OR v_version_number < 1
        OR v_title IS NULL OR v_source_url IS NULL OR v_source_url !~ '^https?://'
        OR v_rights_status IS DISTINCT FROM 'reference_only'
        OR v_rights_evidence IS NULL
        OR coalesce((v_document->>'storageAllowed')::boolean, true) THEN
        RAISE EXCEPTION 'Documento inválido ou com direitos não liberados para importação referencial: %', coalesce(v_title, '(sem título)');
      END IF;

      IF coalesce(v_document->>'purpose', '') LIKE 'discursive%' THEN
        v_phase := 'prova_discursiva';
        v_session_label := 'prova_discursiva';
      ELSE
        v_phase := 'prova_objetiva';
        v_session_label := 'prova_objetiva';
      END IF;

      v_session_id := NULL;
      INSERT INTO public.exam_sessions(
        contest_code, contest_name, board, exam_year, phase,
        session_label, session_date, status, created_by
      )
      VALUES(
        v_contest_code, v_contest_name, v_board, v_exam_year, v_phase,
        v_session_label, v_session_date, 'draft', auth.uid()
      )
      ON CONFLICT (contest_code, exam_year, phase, session_label) DO NOTHING
      RETURNING id INTO v_session_id;

      IF v_session_id IS NOT NULL THEN
        v_sessions_inserted := v_sessions_inserted + 1;
      ELSE
        SELECT id, contest_name, board, session_date
          INTO v_session_id, v_existing_name, v_existing_board, v_existing_date
        FROM public.exam_sessions
        WHERE contest_code = v_contest_code
          AND exam_year = v_exam_year
          AND phase = v_phase
          AND session_label = v_session_label;

        IF v_session_id IS NULL OR v_existing_name IS DISTINCT FROM v_contest_name
          OR v_existing_board IS DISTINCT FROM v_board
          OR v_existing_date IS DISTINCT FROM v_session_date THEN
          RAISE EXCEPTION 'A sessão existente diverge dos metadados do manifesto (% / %).', v_contest_code, v_exam_year;
        END IF;
      END IF;

      v_document_id := NULL;
      INSERT INTO public.exam_documents(
        exam_session_id, document_kind, booklet_code, version_number,
        title, source_url, rights_status, rights_evidence,
        publication_status, created_by
      )
      VALUES(
        v_session_id, v_document_kind, v_booklet_code, v_version_number,
        v_title, v_source_url, v_rights_status, v_rights_evidence,
        'registered', auth.uid()
      )
      ON CONFLICT (exam_session_id, document_kind, booklet_code, version_number) DO NOTHING
      RETURNING id INTO v_document_id;

      IF v_document_id IS NOT NULL THEN
        v_documents_inserted := v_documents_inserted + 1;
      ELSE
        SELECT id, title, source_url, rights_status, rights_evidence
          INTO v_document_id, v_existing_title, v_existing_url,
               v_existing_rights_status, v_existing_rights_evidence
        FROM public.exam_documents
        WHERE exam_session_id = v_session_id
          AND document_kind = v_document_kind
          AND booklet_code = v_booklet_code
          AND version_number = v_version_number;

        IF v_document_id IS NULL OR v_existing_title IS DISTINCT FROM v_title
          OR v_existing_url IS DISTINCT FROM v_source_url
          OR v_existing_rights_status IS DISTINCT FROM v_rights_status
          OR v_existing_rights_evidence IS DISTINCT FROM v_rights_evidence THEN
          RAISE EXCEPTION 'Documento já cadastrado com metadados divergentes: %', v_title;
        END IF;
        v_documents_existing := v_documents_existing + 1;
      END IF;
    END LOOP;
  END LOOP;

  RETURN jsonb_build_object(
    'sessions_inserted', v_sessions_inserted,
    'documents_inserted', v_documents_inserted,
    'documents_existing', v_documents_existing,
    'files_downloaded', 0,
    'files_stored', 0,
    'published', 0
  );
END;
$prf$;

REVOKE ALL ON FUNCTION public.import_exam_source_registry(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_exam_source_registry(jsonb) TO authenticated;
