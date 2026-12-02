-- 0014: evolução da API da folha de respostas sem reescrever a migration 0013.
-- A 0013 já foi aplicada em ambientes existentes; por isso, novas funções/contratos
-- devem ser versionados nesta migration aditiva.

CREATE OR REPLACE FUNCTION public.get_exam_answer_sheet_status(p_session uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.exam_sessions
    WHERE id = p_session
      AND status = 'published'
  ) THEN
    RAISE EXCEPTION 'Prova indisponível.';
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'booklet_code', akv.booklet_code,
        'key_status', akv.key_status,
        'version_number', akv.version_number,
        'reviewed_at', akv.reviewed_at,
        'item_count', (
          SELECT count(*)
          FROM public.answer_key_items i
          WHERE i.answer_key_version_id = akv.id
            AND i.item_status <> 'not_applicable'
        ),
        'item_numbers', (
          SELECT coalesce(
            jsonb_agg(i.item_number ORDER BY i.item_number),
            '[]'::jsonb
          )
          FROM public.answer_key_items i
          WHERE i.answer_key_version_id = akv.id
            AND i.item_status <> 'not_applicable'
        ),
        'annulled_count', (
          SELECT count(*)
          FROM public.answer_key_items i
          WHERE i.answer_key_version_id = akv.id
            AND i.item_status = 'annulled'
        )
      )
      ORDER BY akv.booklet_code
    ),
    '[]'::jsonb
  )
  INTO result
  FROM public.answer_key_versions akv
  WHERE akv.exam_session_id = p_session
    AND akv.id = public.current_reviewed_answer_key_version(
      p_session,
      akv.booklet_code
    );

  RETURN result;
END;
$prf$;

REVOKE ALL ON FUNCTION public.get_exam_answer_sheet_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_exam_answer_sheet_status(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_exam_sheet_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  sessions_json jsonb;
  attempts_json jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada.';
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
        'session_date', s.session_date
      )
      ORDER BY s.exam_year DESC
    ),
    '[]'::jsonb
  )
  INTO sessions_json
  FROM public.exam_sessions s
  WHERE s.status = 'published'
    AND EXISTS (
      SELECT 1
      FROM public.answer_key_versions akv
      WHERE akv.exam_session_id = s.id
        AND akv.id = public.current_reviewed_answer_key_version(
          s.id,
          akv.booklet_code
        )
    );

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', a.id,
        'exam_session_id', a.exam_session_id,
        'booklet_codes', a.booklet_codes,
        'correct_count', a.correct_count,
        'wrong_count', a.wrong_count,
        'blank_count', a.blank_count,
        'annulled_count', a.annulled_count,
        'net_score', a.net_score,
        'duration_seconds', a.duration_seconds,
        'submitted_at', a.submitted_at
      )
      ORDER BY a.submitted_at DESC
    ),
    '[]'::jsonb
  )
  INTO attempts_json
  FROM (
    SELECT *
    FROM public.exam_sheet_attempts
    WHERE user_id = auth.uid()
    ORDER BY submitted_at DESC
    LIMIT 50
  ) a;

  RETURN jsonb_build_object(
    'sessions', sessions_json,
    'attempts', attempts_json
  );
END;
$prf$;

REVOKE ALL ON FUNCTION public.get_exam_sheet_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_exam_sheet_overview() TO authenticated;
