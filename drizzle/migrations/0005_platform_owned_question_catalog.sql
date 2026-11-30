-- Platform-owned question catalog. Existing student-owned records remain private.
ALTER TABLE public.practice_questions ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.practice_questions
  ADD COLUMN origin_type text NOT NULL DEFAULT 'student_private' CHECK (origin_type IN ('official','adapted','platform_authored','ai_generated','student_private')),
  ADD COLUMN editorial_status text NOT NULL DEFAULT 'private' CHECK (editorial_status IN ('private','draft','in_review','published','rejected','retired')),
  ADD COLUMN created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN reviewed_at timestamptz,
  ADD COLUMN source_url text,
  ADD COLUMN rights_evidence text,
  ADD COLUMN license_name text,
  ADD COLUMN answer_key_version integer NOT NULL DEFAULT 1 CHECK (answer_key_version > 0),
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN retired_at timestamptz;
UPDATE public.practice_questions SET created_by=user_id,origin_type='student_private',editorial_status='private' WHERE user_id IS NOT NULL;
CREATE INDEX practice_questions_catalog_filter ON public.practice_questions(editorial_status,edital_code,subject,exam_year DESC) WHERE editorial_status='published';
CREATE INDEX practice_questions_catalog_topic ON public.practice_questions(edital_item_id,difficulty) WHERE editorial_status='published';
DROP POLICY IF EXISTS questions_read_own ON public.practice_questions;
DROP POLICY IF EXISTS questions_create_own ON public.practice_questions;
CREATE POLICY questions_read_catalog_or_own ON public.practice_questions FOR SELECT TO authenticated USING(editorial_status='published' OR user_id=auth.uid());
CREATE POLICY questions_editor_insert ON public.practice_questions FOR INSERT TO authenticated WITH CHECK(user_id IS NULL AND created_by=auth.uid() AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'moderator')));
CREATE POLICY questions_editor_update ON public.practice_questions FOR UPDATE TO authenticated USING(user_id IS NULL AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'moderator'))) WITH CHECK(user_id IS NULL AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'moderator')));
CREATE POLICY questions_editor_delete ON public.practice_questions FOR DELETE TO authenticated USING(user_id IS NULL AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'moderator')));
GRANT UPDATE, DELETE ON public.practice_questions TO authenticated;
CREATE TRIGGER update_practice_questions_updated_at
  BEFORE UPDATE ON public.practice_questions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
-- Published questions must have an editorial review and traceable rights evidence.
CREATE OR REPLACE FUNCTION public.enforce_question_publication_requirements()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $
BEGIN
  IF NEW.editorial_status = 'published' THEN
    IF NEW.user_id IS NOT NULL THEN
      RAISE EXCEPTION 'Questões privadas não podem ser publicadas no catálogo.';
    END IF;
    IF NEW.reviewed_by IS NULL OR NEW.reviewed_at IS NULL THEN
      RAISE EXCEPTION 'A publicação exige revisão editorial registrada.';
    END IF;
    IF NEW.source IS NULL OR btrim(NEW.source) = '' THEN
      RAISE EXCEPTION 'A publicação exige identificação da fonte.';
    END IF;
    IF NEW.rights_evidence IS NULL OR btrim(NEW.rights_evidence) = '' THEN
      RAISE EXCEPTION 'A publicação exige evidência dos direitos de uso.';
    END IF;
    IF NEW.rights = 'licenciada' AND (NEW.license_name IS NULL OR btrim(NEW.license_name) = '') THEN
      RAISE EXCEPTION 'Questões licenciadas exigem identificação da licença.';
    END IF;
  END IF;
  RETURN NEW;
END;
$;
CREATE TRIGGER enforce_question_publication_requirements
  BEFORE INSERT OR UPDATE ON public.practice_questions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_question_publication_requirements();
-- Students may create personal flashcards from published platform questions.
DROP POLICY IF EXISTS cards_insert_own ON public.review_cards;
CREATE POLICY cards_insert_own ON public.review_cards
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      question_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.practice_questions q
        WHERE q.id = question_id
          AND (q.editorial_status = 'published' OR q.user_id = auth.uid())
      )
    )
  );
DROP POLICY IF EXISTS favorites_insert_own ON public.question_favorites;
CREATE POLICY favorites_insert_own ON public.question_favorites FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND EXISTS(SELECT 1 FROM public.practice_questions q WHERE q.id=question_id AND (q.editorial_status='published' OR q.user_id=auth.uid())));
CREATE OR REPLACE FUNCTION public.submit_practice_answer(p_question uuid,p_selected integer,p_seconds integer,p_confidence integer,p_attempt uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE q public.practice_questions; a public.question_attempts; good boolean;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sessão expirada'; END IF;
 SELECT * INTO q FROM public.practice_questions WHERE id=p_question AND (editorial_status='published' OR user_id=auth.uid());
 IF NOT FOUND THEN RAISE EXCEPTION 'Questão indisponível'; END IF;
 IF p_selected IS NULL OR p_selected<0 OR p_selected>=cardinality(q.options) OR p_seconds IS NULL OR p_seconds<0 OR p_seconds>86400 OR (p_confidence IS NOT NULL AND p_confidence NOT BETWEEN 1 AND 3) THEN RAISE EXCEPTION 'Resposta inválida'; END IF;
 good := p_selected=q.correct_index;
 INSERT INTO public.question_attempts(id,user_id,question_id,selected_index,is_correct,duration_seconds,confidence) VALUES(p_attempt,auth.uid(),q.id,p_selected,good,p_seconds,p_confidence) ON CONFLICT(id) DO NOTHING RETURNING * INTO a;
 IF NOT FOUND THEN
  SELECT * INTO a FROM public.question_attempts WHERE id=p_attempt AND user_id=auth.uid() AND question_id=p_question;
  IF NOT FOUND THEN RAISE EXCEPTION 'Tentativa inválida'; END IF;
  RETURN to_jsonb(a);
 END IF;
 IF NOT good THEN
  INSERT INTO public.error_notebook(user_id,question_id,subject,topic,description,correction,reference,edital_code) VALUES(auth.uid(),q.id,q.subject,q.topic,q.prompt,q.explanation,q.source,q.edital_code)
  ON CONFLICT(user_id,question_id) DO UPDATE SET occurrences=public.error_notebook.occurrences+1,last_error_at=now(),resolved=false;
  INSERT INTO public.review_cards(user_id,question_id,front,back,subject,topic) VALUES(auth.uid(),q.id,q.prompt,q.options[q.correct_index+1] || E'\n\n' || q.explanation,q.subject,q.topic)
  ON CONFLICT(user_id,question_id) DO UPDATE SET due_at=now(),version=public.review_cards.version+1;
 END IF;
 INSERT INTO public.study_sessions(user_id,edital_item_id,subject_name,session_type,duration_minutes,questions_answered,questions_correct,notes)
 VALUES(auth.uid(),q.edital_item_id,q.subject,'questoes',ceil(p_seconds/60.0)::integer,1,CASE WHEN good THEN 1 ELSE 0 END,'Resolução no Banco de Questões');
 IF q.edital_item_id IS NOT NULL THEN
  INSERT INTO public.user_edital_progress(user_id,edital_item_id,questions_answered,questions_correct) VALUES(auth.uid(),q.edital_item_id,1,CASE WHEN good THEN 1 ELSE 0 END)
  ON CONFLICT(user_id,edital_item_id) DO UPDATE SET questions_answered=public.user_edital_progress.questions_answered+1,questions_correct=public.user_edital_progress.questions_correct+CASE WHEN good THEN 1 ELSE 0 END;
 END IF;
 RETURN to_jsonb(a);
END $$;
REVOKE ALL ON FUNCTION public.submit_practice_answer(uuid,integer,integer,integer,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_practice_answer(uuid,integer,integer,integer,uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.submit_practice_response(p_question uuid,p_selected integer,p_seconds integer,p_attempt uuid,p_confidence integer DEFAULT NULL)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$ SELECT public.submit_practice_answer(p_question,p_selected,p_seconds,p_confidence,p_attempt); $$;
REVOKE ALL ON FUNCTION public.submit_practice_response(uuid,integer,integer,uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_practice_response(uuid,integer,integer,uuid,integer) TO authenticated;
