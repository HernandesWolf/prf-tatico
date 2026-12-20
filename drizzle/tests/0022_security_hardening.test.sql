\set ON_ERROR_STOP on

-- 0022: has_role/handle_new_user revogadas de PUBLIC/anon, auth.uid() em
-- políticas RLS na forma (select auth.uid()), isolamento intacto.

DO $$
BEGIN
  IF has_function_privilege('anon', 'public.has_role(uuid, public.app_role)', 'EXECUTE') THEN
    RAISE EXCEPTION 'anon ainda executa has_role';
  END IF;
  IF NOT has_function_privilege('authenticated', 'public.has_role(uuid, public.app_role)', 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated perdeu EXECUTE em has_role (RLS quebraria)';
  END IF;
  IF has_function_privilege('anon', 'public.handle_new_user()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.handle_new_user()', 'EXECUTE') THEN
    RAISE EXCEPTION 'cliente ainda executa handle_new_user';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        replace(coalesce(qual, ''), '( SELECT auth.uid() AS uid)', '') LIKE '%auth.uid()%'
        OR replace(coalesce(with_check, ''), '( SELECT auth.uid() AS uid)', '') LIKE '%auth.uid()%'
      )
  ) THEN
    RAISE EXCEPTION 'ainda há política RLS com auth.uid() sem subselect';
  END IF;
END;
$$;

INSERT INTO auth.users(id,email) VALUES
 ('00000000-0000-0000-0000-0000000000e1','hardening-a@example.test'),
 ('00000000-0000-0000-0000-0000000000e2','hardening-editor@example.test')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.profiles(id,email) VALUES
 ('00000000-0000-0000-0000-0000000000e1','hardening-a@example.test'),
 ('00000000-0000-0000-0000-0000000000e2','hardening-editor@example.test')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.user_roles(user_id, role) VALUES
 ('00000000-0000-0000-0000-0000000000e2','admin')
ON CONFLICT (user_id, role) DO NOTHING;

-- Aluno autenticado: vê o próprio perfil, não o do outro; has_role responde.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000e1',false);
DO $$
BEGIN
  IF (SELECT count(*) FROM public.profiles
      WHERE id = '00000000-0000-0000-0000-0000000000e1') <> 1 THEN
    RAISE EXCEPTION 'aluno não vê o próprio perfil após 0022';
  END IF;
  IF (SELECT count(*) FROM public.profiles
      WHERE id = '00000000-0000-0000-0000-0000000000e2') <> 0 THEN
    RAISE EXCEPTION 'RLS vazou perfil de outro usuário após 0022';
  END IF;
  IF public.has_role('00000000-0000-0000-0000-0000000000e1','admin') THEN
    RAISE EXCEPTION 'has_role marcou aluno comum como admin';
  END IF;
  IF NOT public.has_role('00000000-0000-0000-0000-0000000000e2','admin') THEN
    RAISE EXCEPTION 'has_role não reconheceu admin após 0022';
  END IF;
END;
$$;
RESET ROLE;

-- Anon não executa has_role nem lê perfis.
SET ROLE anon;
DO $$
BEGIN
  BEGIN
    PERFORM public.has_role('00000000-0000-0000-0000-0000000000e2','admin');
    RAISE EXCEPTION 'anon conseguiu executar has_role';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- esperado
  END;
END;
$$;
RESET ROLE;

SELECT 'OK 0022 security hardening' AS result;
