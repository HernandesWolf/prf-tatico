CREATE TABLE public.practice_questions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 prompt text NOT NULL CHECK(length(prompt) BETWEEN 1 AND 12000), options text[] NOT NULL CHECK(cardinality(options) BETWEEN 2 AND 5),
 correct_index integer NOT NULL CHECK(correct_index BETWEEN 0 AND 4), explanation text NOT NULL DEFAULT '', subject text NOT NULL, topic text NOT NULL DEFAULT '',
 question_type text NOT NULL DEFAULT 'certo_errado' CHECK(question_type IN ('certo_errado','multipla_escolha')),
 difficulty text NOT NULL DEFAULT 'media' CHECK(difficulty IN ('facil','media','dificil')),
 board text NOT NULL DEFAULT 'Autoral', exam_year integer CHECK(exam_year BETWEEN 1900 AND 2200), source text NOT NULL,
 rights text NOT NULL CHECK(rights IN ('propria','licenciada','publica')), edital_code text NOT NULL DEFAULT 'PRF-2027-BASE',
 edital_item_id uuid REFERENCES public.edital_items(id), tags text[] NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(correct_index < cardinality(options))
);
GRANT SELECT, INSERT ON public.practice_questions TO authenticated;
GRANT ALL ON public.practice_questions TO service_role;
ALTER TABLE public.practice_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY questions_read_own ON public.practice_questions FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY questions_create_own ON public.practice_questions FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid());
CREATE TABLE public.question_attempts (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 question_id uuid NOT NULL REFERENCES public.practice_questions(id) ON DELETE CASCADE, selected_index integer NOT NULL,
 is_correct boolean NOT NULL, duration_seconds integer NOT NULL DEFAULT 0 CHECK(duration_seconds BETWEEN 0 AND 86400), confidence integer CHECK(confidence BETWEEN 1 AND 3), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.question_attempts TO authenticated;
GRANT ALL ON public.question_attempts TO service_role;
ALTER TABLE public.question_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY attempts_read_own ON public.question_attempts FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE TABLE public.question_favorites (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, question_id uuid NOT NULL REFERENCES public.practice_questions(id) ON DELETE CASCADE, PRIMARY KEY(user_id,question_id)
);
GRANT SELECT, INSERT, DELETE ON public.question_favorites TO authenticated;
GRANT ALL ON public.question_favorites TO service_role;
ALTER TABLE public.question_favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY favorites_read_own ON public.question_favorites FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY favorites_insert_own ON public.question_favorites FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND EXISTS(SELECT 1 FROM public.practice_questions q WHERE q.id=question_id AND q.user_id=auth.uid()));
CREATE POLICY favorites_delete_own ON public.question_favorites FOR DELETE TO authenticated USING(user_id=auth.uid());
CREATE TABLE public.error_notebook (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 question_id uuid REFERENCES public.practice_questions(id) ON DELETE CASCADE, subject text NOT NULL, topic text NOT NULL DEFAULT '',
 description text NOT NULL, cause text NOT NULL DEFAULT 'nao_classificado' CHECK(cause IN ('nao_classificado','desconhecimento','interpretacao','desatencao','esquecimento','confusao_conceitual','confusao_legislativa','calculo','estrategia','pressa','excesso_confianca')),
 correction text NOT NULL DEFAULT '', reference text NOT NULL DEFAULT '', resolved boolean NOT NULL DEFAULT false,
 occurrences integer NOT NULL DEFAULT 1, last_error_at timestamptz NOT NULL DEFAULT now(), edital_code text NOT NULL DEFAULT 'PRF-2027-BASE',
 UNIQUE(user_id,question_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.error_notebook TO authenticated;
GRANT ALL ON public.error_notebook TO service_role;
ALTER TABLE public.error_notebook ENABLE ROW LEVEL SECURITY;
CREATE POLICY errors_read_own ON public.error_notebook FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY errors_insert_manual ON public.error_notebook FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND question_id IS NULL);
CREATE POLICY errors_update_own ON public.error_notebook FOR UPDATE TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
CREATE POLICY errors_delete_own ON public.error_notebook FOR DELETE TO authenticated USING(user_id=auth.uid());
CREATE TABLE public.review_cards (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 question_id uuid REFERENCES public.practice_questions(id) ON DELETE CASCADE, front text NOT NULL CHECK(length(front) BETWEEN 1 AND 12000), back text NOT NULL CHECK(length(back) BETWEEN 1 AND 16000),
 subject text NOT NULL, topic text NOT NULL DEFAULT '', tags text[] NOT NULL DEFAULT '{}', favorite boolean NOT NULL DEFAULT false,
 due_at timestamptz NOT NULL DEFAULT now(), fsrs_card jsonb, version integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,question_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.review_cards TO authenticated;
GRANT ALL ON public.review_cards TO service_role;
ALTER TABLE public.review_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY cards_read_own ON public.review_cards FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY cards_insert_own ON public.review_cards FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND (question_id IS NULL OR EXISTS(SELECT 1 FROM public.practice_questions q WHERE q.id=question_id AND q.user_id=auth.uid())));
CREATE POLICY cards_update_own ON public.review_cards FOR UPDATE TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
CREATE POLICY cards_delete_own ON public.review_cards FOR DELETE TO authenticated USING(user_id=auth.uid());
CREATE TABLE public.card_reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 card_id uuid NOT NULL REFERENCES public.review_cards(id) ON DELETE CASCADE, rating integer NOT NULL CHECK(rating BETWEEN 1 AND 4), due_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.card_reviews TO authenticated;
GRANT ALL ON public.card_reviews TO service_role;
ALTER TABLE public.card_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY reviews_read_own ON public.card_reviews FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE INDEX attempts_user_date ON public.question_attempts(user_id,created_at DESC);
CREATE INDEX cards_user_due ON public.review_cards(user_id,due_at);
CREATE OR REPLACE FUNCTION public.submit_practice_answer(p_question uuid,p_selected integer,p_seconds integer,p_confidence integer,p_attempt uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE q public.practice_questions; a public.question_attempts; good boolean;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sessão expirada'; END IF;
 SELECT * INTO q FROM public.practice_questions WHERE id=p_question AND user_id=auth.uid();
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
 ON CONFLICT(user_id,question_id) DO UPDATE SET occurrences=error_notebook.occurrences+1,last_error_at=now(),resolved=false;
 INSERT INTO public.review_cards(user_id,question_id,front,back,subject,topic) VALUES(auth.uid(),q.id,q.prompt,q.options[q.correct_index+1] || E'\n\n' || q.explanation,q.subject,q.topic)
 ON CONFLICT(user_id,question_id) DO UPDATE SET due_at=now(),version=review_cards.version+1;
 END IF;
 INSERT INTO public.study_sessions(user_id,edital_item_id,subject_name,session_type,duration_minutes,questions_answered,questions_correct,notes) VALUES(auth.uid(),q.edital_item_id,q.subject,'questoes',ceil(p_seconds/60.0)::integer,1,CASE WHEN good THEN 1 ELSE 0 END,'Resolução no Banco de Questões');
 IF q.edital_item_id IS NOT NULL THEN
 INSERT INTO public.user_edital_progress(user_id,edital_item_id,questions_answered,questions_correct) VALUES(auth.uid(),q.edital_item_id,1,CASE WHEN good THEN 1 ELSE 0 END)
 ON CONFLICT(user_id,edital_item_id) DO UPDATE SET questions_answered=user_edital_progress.questions_answered+1,questions_correct=user_edital_progress.questions_correct+CASE WHEN good THEN 1 ELSE 0 END;
 END IF;
 RETURN to_jsonb(a);
END $$;
REVOKE ALL ON FUNCTION public.submit_practice_answer(uuid,integer,integer,integer,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_practice_answer(uuid,integer,integer,integer,uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.complete_card_review(p_card uuid,p_version integer,p_rating integer,p_due timestamptz,p_state jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 4 OR p_due IS NULL OR p_state IS NULL THEN RAISE EXCEPTION 'Revisão inválida'; END IF;
 UPDATE public.review_cards SET due_at=p_due,fsrs_card=p_state,version=version+1 WHERE id=p_card AND user_id=auth.uid() AND version=p_version;
 IF NOT FOUND THEN RAISE EXCEPTION 'Cartão atualizado em outra sessão. Recarregue a fila.'; END IF;
 INSERT INTO public.card_reviews(user_id,card_id,rating,due_at) VALUES(auth.uid(),p_card,p_rating,p_due);
 RETURN true;
END $$;
GRANT INSERT ON public.card_reviews TO authenticated;
CREATE POLICY reviews_insert_own ON public.card_reviews FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND EXISTS(SELECT 1 FROM public.review_cards c WHERE c.id=card_id AND c.user_id=auth.uid()));
REVOKE ALL ON FUNCTION public.complete_card_review(uuid,integer,integer,timestamptz,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.complete_card_review(uuid,integer,integer,timestamptz,jsonb) TO authenticated;