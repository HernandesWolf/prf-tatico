-- Protect answer keys at the database privilege boundary.
-- Candidate sessions may read question statements and options, but not answer keys.
REVOKE SELECT ON TABLE public.practice_questions FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  id, prompt, options, subject, topic, question_type, difficulty, board,
  exam_year, source, rights, edital_code, edital_item_id, tags, created_at,
  origin_type, editorial_status, source_url
) ON TABLE public.practice_questions TO authenticated;

-- Editorial users retrieve full catalog records through a role-checked definer function.
CREATE OR REPLACE FUNCTION public.list_editorial_questions()
RETURNS SETOF public.practice_questions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL
    OR NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  THEN
    RAISE EXCEPTION 'Acesso restrito à equipe editorial.';
  END IF;

  RETURN QUERY
    SELECT q.*
    FROM public.practice_questions q
    WHERE q.user_id IS NULL
    ORDER BY q.created_at DESC
    LIMIT 100;
END;
$$;
REVOKE ALL ON FUNCTION public.list_editorial_questions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_editorial_questions() TO authenticated;

-- Answer and explanation are returned only after a persisted attempt owned by the caller.
CREATE OR REPLACE FUNCTION public.reveal_practice_answer(p_question uuid, p_attempt uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  answer jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.question_attempts a
    WHERE a.id = p_attempt
      AND a.question_id = p_question
      AND a.user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'O gabarito só fica disponível após uma tentativa registrada.';
  END IF;

  SELECT jsonb_build_object(
    'correct_index', q.correct_index,
    'explanation', q.explanation
  )
  INTO answer
  FROM public.practice_questions q
  WHERE q.id = p_question
    AND (q.editorial_status IN ('published', 'retired') OR q.user_id = auth.uid());

  IF answer IS NULL THEN
    RAISE EXCEPTION 'Questão indisponível.';
  END IF;

  RETURN answer;
END;
$$;
REVOKE ALL ON FUNCTION public.reveal_practice_answer(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reveal_practice_answer(uuid, uuid) TO authenticated;
