-- Make the reviewed, current answer-key version authoritative for historical questions.
-- Attempts retain the exact key version used so later rectifications never rewrite history.

ALTER TABLE public.answer_key_items
  ADD COLUMN correct_index integer,
  ADD CONSTRAINT answer_key_items_correct_index_nonnegative
    CHECK (correct_index IS NULL OR correct_index >= 0),
  ADD CONSTRAINT answer_key_items_answered_requires_correct_index
    CHECK (
      (item_status = 'answered' AND correct_index IS NOT NULL)
      OR (item_status <> 'answered' AND correct_index IS NULL)
    ) NOT VALID;

ALTER TABLE public.question_attempts
  ADD COLUMN answer_key_version_id uuid
    REFERENCES public.answer_key_versions(id) ON DELETE RESTRICT;

CREATE INDEX question_attempts_answer_key_version_idx
  ON public.question_attempts(answer_key_version_id)
  WHERE answer_key_version_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.validate_answer_key_item_correct_index()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $prf$
DECLARE
  option_count integer;
BEGIN
  IF NEW.item_status = 'annulled' THEN
    IF NEW.correct_index IS NOT NULL THEN
      RAISE EXCEPTION 'Item anulado não pode possuir índice de resposta correta.';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.item_status = 'answered' THEN
    IF NEW.correct_index IS NULL THEN
      RAISE EXCEPTION 'Item respondido exige índice de resposta associado à questão normalizada.';
    END IF;

    IF NEW.question_id IS NOT NULL THEN
      SELECT cardinality(options)
        INTO option_count
      FROM public.practice_questions
      WHERE id = NEW.question_id;

      IF option_count IS NULL OR NEW.correct_index >= option_count THEN
        RAISE EXCEPTION 'Índice de resposta fora das alternativas da questão.';
      END IF;
    END IF;
  ELSIF NEW.correct_index IS NOT NULL THEN
    RAISE EXCEPTION 'Item não aplicável não pode possuir índice de resposta.';
  END IF;

  RETURN NEW;
END;
$prf$;

DROP TRIGGER IF EXISTS validate_answer_key_item_correct_index
  ON public.answer_key_items;
CREATE TRIGGER validate_answer_key_item_correct_index
  BEFORE INSERT OR UPDATE ON public.answer_key_items
  FOR EACH ROW EXECUTE FUNCTION public.validate_answer_key_item_correct_index();

CREATE OR REPLACE FUNCTION public.submit_practice_answer(
  p_question uuid,
  p_selected integer,
  p_seconds integer,
  p_confidence integer,
  p_attempt uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  q public.practice_questions;
  a public.question_attempts;
  good boolean;
  resolved_correct_index integer;
  resolved_explanation text;
  resolved_key_version_id uuid;
  key_version_count integer;
  key_item_count integer;
  key_version_ids uuid[];
  key_item_annulled boolean;
  key_version_annulled boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada';
  END IF;

  SELECT *
    INTO q
  FROM public.practice_questions
  WHERE id = p_question
    AND (editorial_status = 'published' OR user_id = auth.uid());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Questão indisponível';
  END IF;

  IF p_selected IS NULL
    OR p_selected < 0
    OR p_selected >= cardinality(q.options)
    OR p_seconds IS NULL
    OR p_seconds < 0
    OR p_seconds > 86400
    OR (p_confidence IS NOT NULL AND p_confidence NOT BETWEEN 1 AND 3) THEN
    RAISE EXCEPTION 'Resposta inválida';
  END IF;

  -- Resolve the current reviewed key through the exact question-booklet item.
  -- More than one matching current key is ambiguous and must be fixed editorially.
  SELECT
    count(DISTINCT akv.id),
    count(DISTINCT aki.id),
    min(aki.correct_index),
    min(aki.explanation),
    array_agg(DISTINCT akv.id),
    bool_or(aki.item_status = 'annulled'),
    bool_or(akv.key_status = 'annulled')
  INTO
    key_version_count,
    key_item_count,
    resolved_correct_index,
    resolved_explanation,
    key_version_ids,
    key_item_annulled,
    key_version_annulled
  FROM public.exam_document_questions edq
  JOIN public.exam_documents question_doc
    ON question_doc.id = edq.document_id
   AND question_doc.document_kind = 'question_booklet'
   AND question_doc.publication_status = 'published'
  JOIN public.exam_sessions exam
    ON exam.id = question_doc.exam_session_id
   AND exam.status = 'published'
   AND exam.exam_year = q.exam_year
  JOIN public.answer_key_versions akv
    ON akv.exam_session_id = exam.id
   AND akv.booklet_code = question_doc.booklet_code
   AND akv.is_current = true
   AND akv.reviewed_at IS NOT NULL
   AND akv.key_status IN ('final', 'rectified', 'annulled')
  JOIN public.exam_documents key_doc
    ON key_doc.id = akv.source_document_id
   AND key_doc.exam_session_id = akv.exam_session_id
   AND key_doc.booklet_code = akv.booklet_code
   AND key_doc.document_kind IN ('answer_key_final', 'answer_key_rectified')
   AND key_doc.publication_status IN ('reviewed', 'published')
  LEFT JOIN public.answer_key_items aki
    ON aki.answer_key_version_id = akv.id
   AND aki.item_number = edq.item_number
   AND aki.question_id = q.id
  WHERE edq.question_id = q.id;

  IF coalesce(key_version_count, 0) > 1 OR coalesce(key_item_count, 0) > 1 THEN
    RAISE EXCEPTION 'Há mais de um vínculo de gabarito vigente associado a esta questão. A equipe editorial precisa corrigir o vínculo.';
  END IF;

  IF coalesce(key_version_count, 0) = 1 AND coalesce(key_item_count, 0) = 0 THEN
    RAISE EXCEPTION 'O gabarito oficial vigente não possui item cadastrado para esta questão.';
  END IF;

  IF coalesce(key_version_count, 0) = 1 THEN
    IF coalesce(key_item_annulled, false) OR coalesce(key_version_annulled, false) THEN
      RAISE EXCEPTION 'Esta questão foi anulada no gabarito oficial e não pode ser pontuada como questão comum.';
    END IF;
    IF resolved_correct_index IS NULL THEN
      RAISE EXCEPTION 'O gabarito oficial vigente ainda não possui resposta normalizada para esta questão.';
    END IF;
    resolved_key_version_id := key_version_ids[1];
    resolved_explanation := coalesce(resolved_explanation, q.explanation);
  ELSE
    -- Personal and platform-authored questions keep their own reviewed answer.
    resolved_correct_index := q.correct_index;
    resolved_explanation := q.explanation;
    resolved_key_version_id := NULL;
  END IF;

  IF resolved_correct_index < 0 OR resolved_correct_index >= cardinality(q.options) THEN
    RAISE EXCEPTION 'O gabarito vigente não corresponde às alternativas desta questão.';
  END IF;

  good := p_selected = resolved_correct_index;

  INSERT INTO public.question_attempts(
    id, user_id, question_id, selected_index, is_correct,
    duration_seconds, confidence, answer_key_version_id
  )
  VALUES(
    p_attempt, auth.uid(), q.id, p_selected, good,
    p_seconds, p_confidence, resolved_key_version_id
  )
  ON CONFLICT(id) DO NOTHING
  RETURNING * INTO a;

  IF NOT FOUND THEN
    SELECT *
      INTO a
    FROM public.question_attempts
    WHERE id = p_attempt
      AND user_id = auth.uid()
      AND question_id = p_question;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tentativa inválida';
    END IF;
    RETURN to_jsonb(a);
  END IF;

  IF NOT good THEN
    INSERT INTO public.error_notebook(
      user_id, question_id, subject, topic, description,
      correction, reference, edital_code
    )
    VALUES(
      auth.uid(), q.id, q.subject, q.topic, q.prompt,
      resolved_explanation, q.source, q.edital_code
    )
    ON CONFLICT(user_id, question_id) DO UPDATE
      SET occurrences = public.error_notebook.occurrences + 1,
          last_error_at = now(),
          resolved = false;

    INSERT INTO public.review_cards(
      user_id, question_id, front, back, subject, topic
    )
    VALUES(
      auth.uid(), q.id, q.prompt,
      q.options[resolved_correct_index + 1] || E'\n\n' || resolved_explanation,
      q.subject, q.topic
    )
    ON CONFLICT(user_id, question_id) DO UPDATE
      SET due_at = now(),
          version = public.review_cards.version + 1,
          back = EXCLUDED.back;
  END IF;

  INSERT INTO public.study_sessions(
    user_id, edital_item_id, subject_name, session_type,
    duration_minutes, questions_answered, questions_correct, notes
  )
  VALUES(
    auth.uid(), q.edital_item_id, q.subject, 'questoes',
    ceil(p_seconds / 60.0)::integer, 1,
    CASE WHEN good THEN 1 ELSE 0 END,
    'Resolução no Banco de Questões'
  );

  IF q.edital_item_id IS NOT NULL THEN
    INSERT INTO public.user_edital_progress(
      user_id, edital_item_id, questions_answered, questions_correct
    )
    VALUES(
      auth.uid(), q.edital_item_id, 1,
      CASE WHEN good THEN 1 ELSE 0 END
    )
    ON CONFLICT(user_id, edital_item_id) DO UPDATE
      SET questions_answered = public.user_edital_progress.questions_answered + 1,
          questions_correct = public.user_edital_progress.questions_correct
            + CASE WHEN good THEN 1 ELSE 0 END;
  END IF;

  RETURN to_jsonb(a);
END;
$prf$;

CREATE OR REPLACE FUNCTION public.reveal_practice_answer(
  p_question uuid,
  p_attempt uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  a public.question_attempts;
  q public.practice_questions;
  answer jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada.';
  END IF;

  SELECT *
    INTO a
  FROM public.question_attempts
  WHERE id = p_attempt
    AND question_id = p_question
    AND user_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'O gabarito só fica disponível após uma tentativa registrada.';
  END IF;

  SELECT *
    INTO q
  FROM public.practice_questions
  WHERE id = p_question
    AND (editorial_status IN ('published', 'retired') OR user_id = auth.uid());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Questão indisponível.';
  END IF;

  IF a.answer_key_version_id IS NOT NULL THEN
    SELECT jsonb_build_object(
      'correct_index', aki.correct_index,
      'explanation', coalesce(aki.explanation, q.explanation)
    )
    INTO answer
    FROM public.answer_key_items aki
    WHERE aki.answer_key_version_id = a.answer_key_version_id
      AND aki.question_id = p_question
      AND aki.item_status = 'answered';

    IF answer IS NULL THEN
      RAISE EXCEPTION 'A versão do gabarito usada nesta tentativa não possui resposta disponível.';
    END IF;
    RETURN answer;
  END IF;

  RETURN jsonb_build_object(
    'correct_index', q.correct_index,
    'explanation', q.explanation
  );
END;
$prf$;

REVOKE ALL ON FUNCTION public.submit_practice_answer(uuid, integer, integer, integer, uuid)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_practice_answer(uuid, integer, integer, integer, uuid)
  TO authenticated;

REVOKE ALL ON FUNCTION public.reveal_practice_answer(uuid, uuid)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reveal_practice_answer(uuid, uuid)
  TO authenticated;
