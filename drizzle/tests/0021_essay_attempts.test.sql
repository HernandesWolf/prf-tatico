\set ON_ERROR_STOP on

INSERT INTO auth.users(id,email) VALUES
 ('00000000-0000-0000-0000-0000000000f1','essay-a@example.test'),
 ('00000000-0000-0000-0000-0000000000f2','essay-b@example.test')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.profiles(id,email) VALUES
 ('00000000-0000-0000-0000-0000000000f1','essay-a@example.test'),
 ('00000000-0000-0000-0000-0000000000f2','essay-b@example.test')
ON CONFLICT (id) DO NOTHING;

SET ROLE authenticated;
SELECT public.t_as('00000000-0000-0000-0000-0000000000f1');
INSERT INTO public.essay_attempts(user_id, theme_id, theme_title, body, word_count)
VALUES ('00000000-0000-0000-0000-0000000000f1','treino-1','Tema de treino','Texto de teste.',3);

SELECT public.t_as('00000000-0000-0000-0000-0000000000f2');
DO $$
BEGIN
  IF (SELECT count(*) FROM public.essay_attempts) <> 0 THEN
    RAISE EXCEPTION 'RLS vazou redação de outro usuário';
  END IF;
END;
$$;
RESET ROLE;
