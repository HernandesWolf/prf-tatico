-- Pedagogy summary read model. Keep aggregation in PostgreSQL so UI pages never
-- derive global metrics from a partial/paginated collection.
CREATE INDEX IF NOT EXISTS error_notebook_user_last_error_idx
  ON public.error_notebook (user_id, last_error_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS card_reviews_user_created_idx
  ON public.card_reviews (user_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS practice_questions_published_created_idx
  ON public.practice_questions (created_at DESC, id DESC)
  WHERE editorial_status = 'published';

CREATE OR REPLACE FUNCTION public.get_pedagogy_metrics()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_answered bigint;
  v_correct bigint;
  v_seconds bigint;
  v_open_errors bigint;
  v_recurring_errors bigint;
  v_due_cards bigint;
  v_reviewed bigint;
  v_successful_reviews bigint;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada' USING ERRCODE = '28000';
  END IF;

  -- SECURITY INVOKER is intentional: the existing table grants and RLS
  -- policies remain the authorization boundary for every aggregate below.
  SELECT count(*),
         count(*) FILTER (WHERE is_correct),
         coalesce(sum(duration_seconds), 0)
    INTO v_answered, v_correct, v_seconds
    FROM public.question_attempts;

  SELECT count(*) FILTER (WHERE NOT resolved),
         count(*) FILTER (WHERE NOT resolved AND occurrences > 1)
    INTO v_open_errors, v_recurring_errors
    FROM public.error_notebook;

  SELECT count(*) FILTER (WHERE due_at <= now())
    INTO v_due_cards
    FROM public.review_cards;

  SELECT count(*),
         count(*) FILTER (WHERE rating >= 3)
    INTO v_reviewed, v_successful_reviews
    FROM public.card_reviews;

  RETURN jsonb_build_object(
    'answered', v_answered,
    'correct', v_correct,
    'accuracy', CASE WHEN v_answered = 0 THEN NULL
                     ELSE round(v_correct * 100.0 / v_answered)::integer END,
    'seconds', v_seconds,
    'openErrors', v_open_errors,
    'recurringErrors', v_recurring_errors,
    'dueCards', v_due_cards,
    'reviewed', v_reviewed,
    'recall', CASE WHEN v_reviewed = 0 THEN NULL
                   ELSE round(v_successful_reviews * 100.0 / v_reviewed)::integer END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_pedagogy_metrics() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_pedagogy_metrics() TO authenticated;
