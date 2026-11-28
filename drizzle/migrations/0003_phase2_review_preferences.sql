ALTER TABLE public.profiles ADD COLUMN review_retention numeric NOT NULL DEFAULT 0.9 CHECK(review_retention BETWEEN 0.8 AND 0.97), ADD COLUMN review_daily_limit integer NOT NULL DEFAULT 20 CHECK(review_daily_limit BETWEEN 5 AND 100), ADD COLUMN review_max_interval integer NOT NULL DEFAULT 365 CHECK(review_max_interval BETWEEN 7 AND 3650);
REVOKE UPDATE ON public.review_cards FROM authenticated;
GRANT UPDATE(front,back,subject,topic,tags,favorite) ON public.review_cards TO authenticated;
REVOKE INSERT ON public.card_reviews FROM authenticated;
CREATE OR REPLACE FUNCTION public.complete_card_review(p_card uuid,p_version integer,p_rating integer,p_due timestamptz,p_state jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 4 OR p_due IS NULL OR p_due <= now() OR p_due > now()+interval '3651 days' OR p_state IS NULL OR jsonb_typeof(p_state)<>'object' THEN RAISE EXCEPTION 'Revisão inválida'; END IF;
 UPDATE public.review_cards SET due_at=p_due,fsrs_card=p_state,version=version+1 WHERE id=p_card AND user_id=auth.uid() AND version=p_version AND due_at<=now();
 IF NOT FOUND THEN RAISE EXCEPTION 'Cartão atualizado ou ainda não disponível. Recarregue a fila.'; END IF;
 INSERT INTO public.card_reviews(user_id,card_id,rating,due_at) VALUES(auth.uid(),p_card,p_rating,p_due);
 RETURN true;
END $$;