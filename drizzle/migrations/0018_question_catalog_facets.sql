-- Server-side, user-scoped question catalog pagination.
-- SECURITY INVOKER preserves RLS and column-level answer-key restrictions.
CREATE OR REPLACE FUNCTION public.list_practice_questions_page(
  p_page integer DEFAULT 0,
  p_page_size integer DEFAULT 8,
  p_search text DEFAULT NULL,
  p_subject text DEFAULT NULL,
  p_edital_code text DEFAULT NULL,
  p_status text DEFAULT 'all',
  p_difficulty text DEFAULT NULL,
  p_board text DEFAULT NULL,
  p_question_type text DEFAULT NULL,
  p_exam_year integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_search text := nullif(btrim(p_search), '');
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada' USING ERRCODE = '28000';
  END IF;
  IF p_page IS NULL OR p_page < 0 OR p_page > 100000
     OR p_page_size IS NULL OR p_page_size < 1 OR p_page_size > 50 THEN
    RAISE EXCEPTION 'Parâmetros de paginação inválidos' USING ERRCODE = '22023';
  END IF;
  IF p_status IS NULL OR p_status NOT IN ('all', 'new', 'wrong', 'favorite') THEN
    RAISE EXCEPTION 'Filtro de histórico inválido' USING ERRCODE = '22023';
  END IF;

  RETURN (
    WITH filtered AS MATERIALIZED (
      SELECT
        q.id, q.prompt, q.options, q.subject, q.topic, q.question_type,
        q.difficulty, q.board, q.exam_year, q.source, q.rights,
        q.edital_code, q.edital_item_id, q.tags, q.created_at,
        q.origin_type, q.editorial_status, q.source_url
      FROM public.practice_questions q
      WHERE
        (p_subject IS NULL OR q.subject = p_subject)
        AND (p_edital_code IS NULL OR q.edital_code = p_edital_code)
        AND (p_difficulty IS NULL OR q.difficulty = p_difficulty)
        AND (p_board IS NULL OR q.board = p_board)
        AND (p_question_type IS NULL OR q.question_type = p_question_type)
        AND (p_exam_year IS NULL OR q.exam_year = p_exam_year)
        AND (
          v_search IS NULL
          OR position(
            lower(v_search) IN lower(
              concat_ws(' ', q.prompt, q.topic, array_to_string(q.tags, ' '))
            )
          ) > 0
        )
        AND (
          p_status = 'all'
          OR (
            p_status = 'new'
            AND NOT EXISTS (
              SELECT 1 FROM public.question_attempts a
              WHERE a.question_id = q.id AND a.user_id = auth.uid()
            )
          )
          OR (
            p_status = 'wrong'
            AND EXISTS (
              SELECT 1 FROM public.question_attempts a
              WHERE a.question_id = q.id
                AND a.user_id = auth.uid()
                AND NOT a.is_correct
            )
          )
          OR (
            p_status = 'favorite'
            AND EXISTS (
              SELECT 1 FROM public.question_favorites f
              WHERE f.question_id = q.id AND f.user_id = auth.uid()
            )
          )
        )
    ),
    page_rows AS (
      SELECT * FROM filtered
      ORDER BY created_at DESC, id DESC
      OFFSET (p_page * p_page_size)
      LIMIT p_page_size
    )
    SELECT jsonb_build_object(
      'total', (SELECT count(*) FROM filtered),
      'items', coalesce(
        (SELECT jsonb_agg(to_jsonb(page_rows) ORDER BY page_rows.created_at DESC, page_rows.id DESC)
         FROM page_rows),
        '[]'::jsonb
      ),
      'page', p_page,
      'pageSize', p_page_size,
      'facets', jsonb_build_object(
        'subjects', coalesce((SELECT jsonb_agg(v ORDER BY v) FROM (SELECT DISTINCT subject AS v FROM public.practice_questions WHERE subject IS NOT NULL) s), '[]'::jsonb),
        'boards', coalesce((SELECT jsonb_agg(v ORDER BY v) FROM (SELECT DISTINCT board AS v FROM public.practice_questions WHERE board IS NOT NULL) b), '[]'::jsonb),
        'years', coalesce((SELECT jsonb_agg(v ORDER BY v DESC) FROM (SELECT DISTINCT exam_year AS v FROM public.practice_questions WHERE exam_year IS NOT NULL) y), '[]'::jsonb),
        'editalCodes', coalesce((SELECT jsonb_agg(v ORDER BY v) FROM (SELECT DISTINCT edital_code AS v FROM public.practice_questions WHERE edital_code IS NOT NULL) e), '[]'::jsonb)
      )
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.list_practice_questions_page(
  integer, integer, text, text, text, text, text, text, text, integer
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_practice_questions_page(
  integer, integer, text, text, text, text, text, text, text, integer
) TO authenticated;
