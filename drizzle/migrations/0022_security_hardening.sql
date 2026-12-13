-- 0022: endurecimento de segurança (auditoria somente leitura de 2026-12-13).
--
-- 1. has_role(uuid, app_role) e handle_new_user() foram criadas na 0000 sem o
--    REVOKE padrão aplicado às demais funções do projeto. Sem revoke, PUBLIC
--    (logo, anon via PostgREST) pode executar has_role e sondar se um UUID
--    qualquer é admin/moderator. has_role continua executável por
--    authenticated porque políticas RLS "TO authenticated" a chamam
--    diretamente; funções SECURITY DEFINER que a chamam rodam como owner e
--    não dependem desse grant. handle_new_user é função de trigger: o
--    disparo do trigger não exige EXECUTE do usuário que insere em
--    auth.users, então revogar de todos os papéis de cliente é seguro.
-- 2. auth.uid() dentro de políticas RLS é reavaliado por linha. A forma
--    (select auth.uid()) é avaliada uma vez por consulta (initPlan), sem
--    mudar a semântica. O loop abaixo recria cada política pública que usa
--    auth.uid() "nu", preservando nome, comando, papéis, permissividade e
--    expressões — só troca a chamada pela forma em subselect.
-- 3. Fora desta migration, de propósito: consolidar as 6 políticas RLS
--    sobrepostas (pares leitura publicada + editor). Não há vazamento
--    prático hoje e a equivalência da consolidação precisa de matriz de
--    testes aluno/editor/anon dedicada antes de mexer; fica para uma
--    migration própria.

REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role)
  TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

DO $$
DECLARE
  pol record;
  new_qual text;
  new_check text;
  role_list text;
BEGIN
  -- Materializa a lista antes de dropar/recriar, para não iterar sobre um
  -- catálogo que está mudando durante o loop.
  CREATE TEMP TABLE _policies_0022 ON COMMIT DROP AS
  SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
  FROM pg_policies
  WHERE schemaname = 'public'
    AND (
      replace(coalesce(qual, ''), '(select auth.uid())', '') LIKE '%auth.uid()%'
      OR replace(coalesce(with_check, ''), '(select auth.uid())', '') LIKE '%auth.uid()%'
    );

  FOR pol IN SELECT * FROM _policies_0022 LOOP
    new_qual := CASE WHEN pol.qual IS NULL THEN NULL ELSE
      replace(
        replace(
          replace(pol.qual, '(select auth.uid())', chr(1)),
          'auth.uid()', '(select auth.uid())'
        ),
        chr(1), '(select auth.uid())'
      )
    END;
    new_check := CASE WHEN pol.with_check IS NULL THEN NULL ELSE
      replace(
        replace(
          replace(pol.with_check, '(select auth.uid())', chr(1)),
          'auth.uid()', '(select auth.uid())'
        ),
        chr(1), '(select auth.uid())'
      )
    END;

    SELECT string_agg(quote_ident(r), ', ') INTO role_list
    FROM unnest(pol.roles) AS r;

    EXECUTE format('DROP POLICY %I ON %I.%I',
      pol.policyname, pol.schemaname, pol.tablename);
    EXECUTE format(
      'CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s %s %s',
      pol.policyname,
      pol.schemaname,
      pol.tablename,
      pol.permissive,
      pol.cmd,
      role_list,
      CASE WHEN new_qual IS NULL THEN '' ELSE 'USING (' || new_qual || ')' END,
      CASE WHEN new_check IS NULL THEN '' ELSE 'WITH CHECK (' || new_check || ')' END
    );
  END LOOP;
END;
$$;
