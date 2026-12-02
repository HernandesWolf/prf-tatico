-- 0015: read models e fluxo editorial dos gabaritos históricos.
-- As funções são restritas no banco a admin/moderator; a UI não é a fronteira de segurança.

CREATE OR REPLACE FUNCTION public.get_exam_editorial_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  sessions_json jsonb;
  documents_json jsonb;
  versions_json jsonb;
BEGIN
  IF auth.uid() IS NULL
    OR NOT (
      public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'moderator')
    ) THEN
    RAISE EXCEPTION 'Acesso restrito à equipe editorial.';
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'contest_code', s.contest_code,
        'contest_name', s.contest_name,
        'board', s.board,
        'exam_year', s.exam_year,
        'phase', s.phase,
        'session_date', s.session_date,
        'status', s.status
      )
      ORDER BY s.exam_year DESC, s.contest_code
    ),
    '[]'::jsonb
  )
  INTO sessions_json
  FROM public.exam_sessions s;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', d.id,
        'exam_session_id', d.exam_session_id,
        'document_kind', d.document_kind,
        'booklet_code', d.booklet_code,
        'version_number', d.version_number,
        'title', d.title,
        'source_url', d.source_url,
        'rights_status', d.rights_status,
        'rights_evidence', d.rights_evidence,
        'publication_status', d.publication_status,
        'reviewed_at', d.reviewed_at,
        'created_at', d.created_at
      )
      ORDER BY d.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO documents_json
  FROM public.exam_documents d;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', v.id,
        'exam_session_id', v.exam_session_id,
        'booklet_code', v.booklet_code,
        'version_number', v.version_number,
        'key_status', v.key_status,
        'source_document_id', v.source_document_id,
        'source_document_title', d.title,
        'source_url', d.source_url,
        'is_current', v.is_current,
        'reviewed_at', v.reviewed_at,
        'published_at', v.published_at,
        'notes', v.notes,
        'item_count', (
          SELECT count(*)
          FROM public.answer_key_items i
          WHERE i.answer_key_version_id = v.id
        )
      )
      ORDER BY v.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO versions_json
  FROM public.answer_key_versions v
  LEFT JOIN public.exam_documents d ON d.id = v.source_document_id;

  RETURN jsonb_build_object(
    'sessions', sessions_json,
    'documents', documents_json,
    'versions', versions_json
  );
END;
$prf$;

REVOKE ALL ON FUNCTION public.get_exam_editorial_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_exam_editorial_overview() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_answer_key_version_items(p_version uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  result jsonb;
BEGIN
  IF auth.uid() IS NULL
    OR NOT (
      public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'moderator')
    ) THEN
    RAISE EXCEPTION 'Acesso restrito à equipe editorial.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.answer_key_versions WHERE id = p_version
  ) THEN
    RAISE EXCEPTION 'Versão de gabarito não encontrada.';
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'item_number', i.item_number,
        'answer_value', i.answer_value,
        'item_status', i.item_status,
        'correct_index', i.correct_index,
        'source_note', i.source_note,
        'explanation', i.explanation
      )
      ORDER BY i.item_number
    ),
    '[]'::jsonb
  )
  INTO result
  FROM public.answer_key_items i
  WHERE i.answer_key_version_id = p_version;

  RETURN result;
END;
$prf$;

REVOKE ALL ON FUNCTION public.get_answer_key_version_items(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_answer_key_version_items(uuid) TO authenticated;
