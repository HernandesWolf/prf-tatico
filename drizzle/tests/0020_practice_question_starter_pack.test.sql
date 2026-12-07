\set ON_ERROR_STOP on

CREATE OR REPLACE FUNCTION public.t_as(u text)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', u, false);
END;
$$;
GRANT EXECUTE ON FUNCTION public.t_as(text) TO authenticated;

INSERT INTO auth.users(id,email) VALUES
 ('00000000-0000-0000-0000-0000000000e1','starter-a@example.test'),
 ('00000000-0000-0000-0000-0000000000e2','starter-b@example.test')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.profiles(id,email) VALUES
 ('00000000-0000-0000-0000-0000000000e1','starter-a@example.test'),
 ('00000000-0000-0000-0000-0000000000e2','starter-b@example.test')
ON CONFLICT (id) DO NOTHING;

SET ROLE authenticated;
SELECT public.t_as('00000000-0000-0000-0000-0000000000e1');
DO $$
DECLARE inserted integer;
  result jsonb;
BEGIN
  inserted := public.ensure_practice_question_starters();
  IF inserted <> 8 THEN
    RAISE EXCEPTION 'Esperadas 8 questões iniciais; inseridas: %', inserted;
  END IF;
  IF public.ensure_practice_question_starters() <> 0 THEN
    RAISE EXCEPTION 'Pacote inicial não é idempotente';
  END IF;
  SELECT public.list_practice_questions_page(p_page => 0, p_page_size => 8)
    INTO result;
  IF (result->>'total')::integer < 8
     OR jsonb_array_length(result->'items') <> 8
     OR (SELECT count(*) FROM public.practice_questions WHERE source = 'PRF TÁTICO — Pacote inicial demonstrativo v1') <> 8 THEN
    RAISE EXCEPTION 'Catálogo não retornou o pacote inicial: %', result;
  END IF;
END;
$$;

SELECT public.t_as('00000000-0000-0000-0000-0000000000e2');
DO $block$
DECLARE
  result jsonb;
BEGIN
  IF public.ensure_practice_question_starters() <> 8 THEN
    RAISE EXCEPTION 'Segundo usuário não recebeu seu pacote isolado';
  END IF;
  SELECT public.list_practice_questions_page(p_page => 0, p_page_size => 50)
    INTO result;
  IF (result->>'total')::integer < 8
     OR (SELECT count(*) FROM public.practice_questions WHERE source = 'PRF TÁTICO — Pacote inicial demonstrativo v1') <> 8 THEN
    RAISE EXCEPTION 'Questões de outro usuário vazaram para o catálogo: %', result->>'total';
  END IF;
END;
$block$;
RESET ROLE;

SELECT 'OK: pacote inicial idempotente, acessível e isolado por usuário' AS result;
