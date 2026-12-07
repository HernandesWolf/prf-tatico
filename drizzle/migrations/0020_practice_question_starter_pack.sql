-- First-login practice content: private, clearly identified demonstration questions.
-- These are original study examples, not official PRF/CEBRASPE questions.
CREATE UNIQUE INDEX IF NOT EXISTS practice_questions_starter_pack_user_unique
  ON public.practice_questions (user_id, source, prompt)
  WHERE user_id IS NOT NULL
    AND source = 'PRF TÁTICO — Pacote inicial demonstrativo v1';

CREATE OR REPLACE FUNCTION public.ensure_practice_question_starters()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_inserted integer;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada' USING ERRCODE = '28000';
  END IF;

  INSERT INTO public.practice_questions (
    user_id, created_by, prompt, options, correct_index, explanation,
    subject, topic, question_type, difficulty, board, exam_year,
    source, rights, rights_evidence, edital_code, tags,
    origin_type, editorial_status
  )
  VALUES
    (v_user, v_user,
     'Na lógica proposicional, a condicional p → q é falsa somente quando p é verdadeira e q é falsa.',
     ARRAY['Certo','Errado'], 0,
     'A condicional material só é falsa no caso em que o antecedente é verdadeiro e o consequente é falso. Nos demais casos, inclusive quando o antecedente é falso, ela é verdadeira.',
     'Raciocínio Lógico', 'Lógica proposicional', 'certo_errado', 'media', 'PRF TÁTICO — Autoral', NULL,
     'PRF TÁTICO — Pacote inicial demonstrativo v1', 'propria',
     'Questão original demonstrativa elaborada para o PRF TÁTICO; não reproduz item oficial nem texto de terceiros.',
     'PRF-2027-BASE', ARRAY['lógica','condicional','proposições'], 'platform_authored', 'private'),
    (v_user, v_user,
     'A negação lógica da proposição “p e q” é equivalente à proposição “não p e não q”.',
     ARRAY['Certo','Errado'], 1,
     'Pela lei de De Morgan, a negação de uma conjunção é a disjunção das negações: ¬(p ∧ q) equivale a (¬p ∨ ¬q), e não a (¬p ∧ ¬q).',
     'Raciocínio Lógico', 'Equivalências lógicas', 'certo_errado', 'media', 'PRF TÁTICO — Autoral', NULL,
     'PRF TÁTICO — Pacote inicial demonstrativo v1', 'propria',
     'Questão original demonstrativa elaborada para o PRF TÁTICO; não reproduz item oficial nem texto de terceiros.',
     'PRF-2027-BASE', ARRAY['lógica','De Morgan','negação'], 'platform_authored', 'private'),
    (v_user, v_user,
     'Se p implica q e q é falsa, então p necessariamente é falsa.',
     ARRAY['Certo','Errado'], 0,
     'A afirmação corresponde ao modus tollens: de p → q e ¬q conclui-se ¬p. É uma forma válida de inferência.',
     'Raciocínio Lógico', 'Argumentação e inferências', 'certo_errado', 'media', 'PRF TÁTICO — Autoral', NULL,
     'PRF TÁTICO — Pacote inicial demonstrativo v1', 'propria',
     'Questão original demonstrativa elaborada para o PRF TÁTICO; não reproduz item oficial nem texto de terceiros.',
     'PRF-2027-BASE', ARRAY['lógica','inferência','modus tollens'], 'platform_authored', 'private'),
    (v_user, v_user,
     'A negação de “Todos os candidatos foram convocados” é “Nenhum candidato foi convocado”.',
     ARRAY['Certo','Errado'], 1,
     'A negação de uma proposição universal afirmativa é existencial: “Pelo menos um candidato não foi convocado”. “Nenhum candidato foi convocado” é uma proposição diferente e mais forte.',
     'Língua Portuguesa', 'Interpretação de quantificadores', 'certo_errado', 'media', 'PRF TÁTICO — Autoral', NULL,
     'PRF TÁTICO — Pacote inicial demonstrativo v1', 'propria',
     'Questão original demonstrativa elaborada para o PRF TÁTICO; não reproduz item oficial nem texto de terceiros.',
     'PRF-2027-BASE', ARRAY['quantificadores','negação','interpretação'], 'platform_authored', 'private'),
    (v_user, v_user,
     'Na frase “Os relatórios, que foram revisados, seguiram para publicação”, a oração entre vírgulas tem valor explicativo.',
     ARRAY['Certo','Errado'], 0,
     'A oração adjetiva explicativa acrescenta uma informação acessória sobre o antecedente e aparece isolada por vírgulas. A retirada dela não elimina a estrutura sintática principal.',
     'Língua Portuguesa', 'Orações subordinadas adjetivas', 'certo_errado', 'media', 'PRF TÁTICO — Autoral', NULL,
     'PRF TÁTICO — Pacote inicial demonstrativo v1', 'propria',
     'Questão original demonstrativa elaborada para o PRF TÁTICO; não reproduz item oficial nem texto de terceiros.',
     'PRF-2027-BASE', ARRAY['gramática','orações','pontuação'], 'platform_authored', 'private'),
    (v_user, v_user,
     'A soma de dois números ímpares é sempre um número ímpar.',
     ARRAY['Certo','Errado'], 1,
     'Todo número ímpar pode ser escrito como 2k + 1. A soma de dois ímpares é 2a + 1 + 2b + 1 = 2(a+b+1), que é par.',
     'Raciocínio Lógico', 'Paridade e operações', 'certo_errado', 'facil', 'PRF TÁTICO — Autoral', NULL,
     'PRF TÁTICO — Pacote inicial demonstrativo v1', 'propria',
     'Questão original demonstrativa elaborada para o PRF TÁTICO; não reproduz item oficial nem texto de terceiros.',
     'PRF-2027-BASE', ARRAY['aritmética','paridade'], 'platform_authored', 'private'),
    (v_user, v_user,
     'A média aritmética de um conjunto de valores precisa ser igual a um dos valores observados no conjunto.',
     ARRAY['Certo','Errado'], 1,
     'A média pode não coincidir com nenhum valor da amostra. Por exemplo, a média de 2 e 4 é 3, embora 3 não pertença ao conjunto.',
     'Raciocínio Lógico', 'Estatística descritiva', 'certo_errado', 'facil', 'PRF TÁTICO — Autoral', NULL,
     'PRF TÁTICO — Pacote inicial demonstrativo v1', 'propria',
     'Questão original demonstrativa elaborada para o PRF TÁTICO; não reproduz item oficial nem texto de terceiros.',
     'PRF-2027-BASE', ARRAY['estatística','média'], 'platform_authored', 'private'),
    (v_user, v_user,
     'Em uma proporção direta, mantendo-se constante a razão entre duas grandezas, se uma delas dobra, a outra também dobra.',
     ARRAY['Certo','Errado'], 0,
     'Na proporcionalidade direta, a razão entre as grandezas permanece constante. Multiplicar uma delas por dois exige multiplicar a outra pelo mesmo fator.',
     'Raciocínio Lógico', 'Razão e proporcionalidade', 'certo_errado', 'facil', 'PRF TÁTICO — Autoral', NULL,
     'PRF TÁTICO — Pacote inicial demonstrativo v1', 'propria',
     'Questão original demonstrativa elaborada para o PRF TÁTICO; não reproduz item oficial nem texto de terceiros.',
     'PRF-2027-BASE', ARRAY['proporção','regra de três'], 'platform_authored', 'private')
  ON CONFLICT (user_id, source, prompt)
    WHERE user_id IS NOT NULL
      AND source = 'PRF TÁTICO — Pacote inicial demonstrativo v1'
    DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_practice_question_starters() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_practice_question_starters() TO authenticated;
