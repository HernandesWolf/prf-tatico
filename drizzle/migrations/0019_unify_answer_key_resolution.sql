-- 0019: unificação da correção pelo gabarito versionado.
--
-- Problema (auditoria Fase 0, riscos 2 e 4): existiam dois caminhos de correção
-- com a mesma ideia e predicados diferentes:
--   a) submit_practice_answer (0011) resolvia o gabarito vigente com SQL inline
--      e aceitava key_status IN ('final','rectified','annulled');
--   b) current_reviewed_answer_key_version (0013) resolvia a versão vigente
--      para a folha de respostas e aceitava só ('final','rectified').
-- Além disso, a resposta certa vivia em duas representações sem amarração:
-- answer_key_items.correct_index (usado pelo caminho A) e
-- answer_key_items.answer_value C/E (usado pelo caminho B).
--
-- Esta migration, sem tocar nas migrations 0009-0018:
--   1. torna current_reviewed_answer_key_version a ÚNICA resolvedora da
--      versão vigente e revisada de um caderno (inclui 'annulled'; "vigente"
--      é um fato, "pontuável" é decisão de quem chama);
--   2. cria resolve_current_answer_key_item(p_question), a ÚNICA resolvedora
--      da resposta vigente de uma questão, usada por submit_practice_answer;
--   3. faz submit_exam_answer_sheet recusar explicitamente gabarito anulado;
--   4. preserva o comportamento dos read models (só listam gabaritos
--      pontuáveis) com filtro explícito de key_status;
--   5. amarra correct_index <-> answer_value (C/E) no trigger da 0011.
-- Retificação continua gerando nova versão sem reescrever tentativas antigas:
-- cada tentativa registra a answer_key_version_id usada (0011/0013).

-- 1. Resolvedora única da versão vigente e revisada de um caderno.
-- Contrato: devolve o id da versão vigente revisada (final, retificada ou
-- anulada) ou NULL quando não há nenhuma. NÃO decide se a versão é pontuável:
-- quem chama verifica key_status. Chamadores: submit_practice_answer (via
-- resolve_current_answer_key_item), submit_exam_answer_sheet,
-- get_exam_answer_sheet_status e get_exam_sheet_overview.
CREATE OR REPLACE FUNCTION public.current_reviewed_answer_key_version(p_session uuid, p_booklet text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $prf$
  SELECT akv.id
  FROM public.answer_key_versions akv
  JOIN public.exam_documents key_doc
    ON key_doc.id = akv.source_document_id
   AND key_doc.exam_session_id = akv.exam_session_id
   AND key_doc.booklet_code = akv.booklet_code
   AND key_doc.document_kind IN ('answer_key_final', 'answer_key_rectified')
   AND key_doc.publication_status IN ('reviewed', 'published')
  WHERE akv.exam_session_id = p_session
    AND akv.booklet_code = p_booklet
    AND akv.is_current = true
    AND akv.reviewed_at IS NOT NULL
    AND akv.key_status IN ('final', 'rectified', 'annulled')
$prf$;
REVOKE ALL ON FUNCTION public.current_reviewed_answer_key_version(uuid, text) FROM PUBLIC, anon, authenticated;

-- 2. Resolvedora única da resposta vigente de uma questão.
-- Retorna zero linhas quando a questão não tem vínculo histórico ou quando o
-- vínculo existe mas ainda não há versão vigente revisada: nesses casos o
-- chamador mantém o fallback para practice_questions.correct_index (mesmo
-- comportamento da 0011). Levanta erro editorial explícito quando o vínculo
-- é ambíguo, quando a versão vigente não tem item para a questão, quando o
-- item ou a versão estão anulados, ou quando o item respondido ainda não tem
-- índice normalizado. Uma questão só pode ter um vínculo exato
-- (prova, caderno, item); mais de um é erro editorial, nunca escolha
-- silenciosa.
CREATE OR REPLACE FUNCTION public.resolve_current_answer_key_item(p_question uuid)
RETURNS TABLE (
  resolved_correct_index integer,
  resolved_explanation text,
  resolved_version_id uuid,
  resolved_item_status text,
  resolved_key_status text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  link_count integer;
  link_session uuid;
  link_booklet text;
  link_item integer;
  version_id uuid;
  version_status text;
  item_row public.answer_key_items;
BEGIN
  -- Vínculo exato questão -> item do caderno (mesmas condições de 0011).
  SELECT
    count(DISTINCT (exam.id, question_doc.booklet_code, edq.item_number)),
    (array_agg(exam.id))[1],
    (array_agg(question_doc.booklet_code))[1],
    (array_agg(edq.item_number))[1]
  INTO link_count, link_session, link_booklet, link_item
  FROM public.exam_document_questions edq
  JOIN public.exam_documents question_doc
    ON question_doc.id = edq.document_id
   AND question_doc.document_kind = 'question_booklet'
   AND question_doc.publication_status = 'published'
  JOIN public.exam_sessions exam
    ON exam.id = question_doc.exam_session_id
   AND exam.status = 'published'
  JOIN public.practice_questions q
    ON q.id = edq.question_id
   AND exam.exam_year = q.exam_year
  WHERE edq.question_id = p_question;

  IF link_count > 1 THEN
    RAISE EXCEPTION 'Há mais de um vínculo de gabarito vigente associado a esta questão. A equipe editorial precisa corrigir o vínculo.';
  END IF;

  IF link_count = 0 THEN
    RETURN;
  END IF;

  version_id := public.current_reviewed_answer_key_version(link_session, link_booklet);

  IF version_id IS NULL THEN
    RETURN;
  END IF;

  SELECT key_status INTO version_status
    FROM public.answer_key_versions
   WHERE id = version_id;

  IF version_status = 'annulled' THEN
    RAISE EXCEPTION 'Esta questão foi anulada no gabarito oficial e não pode ser pontuada como questão comum.';
  END IF;

  SELECT * INTO item_row
    FROM public.answer_key_items
   WHERE answer_key_version_id = version_id
     AND item_number = link_item
     AND question_id = p_question;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'O gabarito oficial vigente não possui item cadastrado para esta questão.';
  END IF;

  IF item_row.item_status = 'annulled' THEN
    RAISE EXCEPTION 'Esta questão foi anulada no gabarito oficial e não pode ser pontuada como questão comum.';
  END IF;

  IF item_row.item_status <> 'answered' OR item_row.correct_index IS NULL THEN
    RAISE EXCEPTION 'O gabarito oficial vigente ainda não possui resposta normalizada para esta questão.';
  END IF;

  resolved_correct_index := item_row.correct_index;
  resolved_explanation := item_row.explanation;
  resolved_version_id := version_id;
  resolved_item_status := item_row.item_status;
  resolved_key_status := version_status;
  RETURN NEXT;
  RETURN;
END;
$prf$;
REVOKE ALL ON FUNCTION public.resolve_current_answer_key_item(uuid) FROM PUBLIC, anon, authenticated;

-- 3. submit_practice_answer passa a resolver a resposta vigente pela função
-- única. Todo o resto (tentativa idempotente, caderno de erros, flashcards,
-- sessões e progresso do edital) permanece idêntico ao da 0011.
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
  resolved record;
  resolved_correct_index integer;
  resolved_explanation text;
  resolved_key_version_id uuid;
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

  -- Resolve a resposta vigente pela função única. Sem vínculo histórico ou
  -- sem versão vigente revisada, a questão mantém o próprio gabarito.
  SELECT * INTO resolved FROM public.resolve_current_answer_key_item(p_question);
  IF FOUND THEN
    resolved_correct_index := resolved.resolved_correct_index;
    resolved_explanation := coalesce(resolved.resolved_explanation, q.explanation);
    resolved_key_version_id := resolved.resolved_version_id;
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

REVOKE ALL ON FUNCTION public.submit_practice_answer(uuid, integer, integer, integer, uuid)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_practice_answer(uuid, integer, integer, integer, uuid)
  TO authenticated;

-- 4. submit_exam_answer_sheet: a versão vigente agora pode ser anulada (a
-- resolvedora única inclui 'annulled'). Uma folha nunca é pontuada contra
-- um gabarito anulado: o erro é explícito. Antes desta migration o mesmo
-- caso caía no erro "gabarito ainda não foi publicado"; o resultado (não
-- pontuar) é preservado, o diagnóstico passa a ser verdadeiro.
CREATE OR REPLACE FUNCTION public.submit_exam_answer_sheet(
  p_attempt uuid,
  p_session uuid,
  p_booklets text[],
  p_answers jsonb,
  p_seconds integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  existing public.exam_sheet_attempts;
  saved public.exam_sheet_attempts;
  booklet text;
  version_id uuid;
  version_key_status text;
  version_ids uuid[] := ARRAY[]::uuid[];
  key_row record;
  answer_key text;
  given text;
  outcome text;
  results jsonb := '[]'::jsonb;
  covered integer[] := ARRAY[]::integer[];
  n_correct integer := 0;
  n_wrong integer := 0;
  n_blank integer := 0;
  n_annulled integer := 0;
  entry record;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada.';
  END IF;

  IF p_attempt IS NULL THEN
    RAISE EXCEPTION 'Identificador da tentativa ausente.';
  END IF;

  SELECT * INTO existing FROM public.exam_sheet_attempts WHERE id = p_attempt;
  IF FOUND THEN
    IF existing.user_id <> auth.uid() THEN
      RAISE EXCEPTION 'Tentativa inválida.';
    END IF;
    RETURN to_jsonb(existing);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.exam_sessions WHERE id = p_session AND status = 'published'
  ) THEN
    RAISE EXCEPTION 'Prova indisponível.';
  END IF;

  IF p_booklets IS NULL
    OR cardinality(p_booklets) NOT BETWEEN 1 AND 10
    OR (SELECT count(DISTINCT b) FROM unnest(p_booklets) b) <> cardinality(p_booklets) THEN
    RAISE EXCEPTION 'Selecione os cadernos da tentativa sem repetição.';
  END IF;

  IF p_seconds IS NULL OR p_seconds NOT BETWEEN 0 AND 86400 THEN
    RAISE EXCEPTION 'Tempo de prova inválido.';
  END IF;

  IF p_answers IS NULL OR jsonb_typeof(p_answers) <> 'object' THEN
    RAISE EXCEPTION 'Folha de respostas inválida.';
  END IF;

  FOR entry IN SELECT key, value FROM jsonb_each(p_answers) LOOP
    IF entry.key !~ '^[1-9][0-9]{0,3}$'
      OR jsonb_typeof(entry.value) <> 'string'
      OR (entry.value #>> '{}') NOT IN ('C', 'E') THEN
      RAISE EXCEPTION 'Marcação inválida no item %.', entry.key;
    END IF;
  END LOOP;

  FOREACH booklet IN ARRAY p_booklets LOOP
    version_id := public.current_reviewed_answer_key_version(p_session, booklet);
    IF version_id IS NULL THEN
      RAISE EXCEPTION 'O gabarito revisado do caderno % ainda não foi publicado.', booklet;
    END IF;

    SELECT akv.key_status INTO version_key_status
      FROM public.answer_key_versions akv
     WHERE akv.id = version_id;
    IF version_key_status = 'annulled' THEN
      RAISE EXCEPTION 'O gabarito do caderno % foi anulado e não pode ser usado para correção.', booklet;
    END IF;

    version_ids := version_ids || version_id;

    FOR key_row IN
      SELECT item_number, item_status, answer_value
      FROM public.answer_key_items
      WHERE answer_key_version_id = version_id
        AND item_status <> 'not_applicable'
      ORDER BY item_number
    LOOP
      IF key_row.item_number = ANY(covered) THEN
        RAISE EXCEPTION 'Os cadernos selecionados repetem o item %.', key_row.item_number;
      END IF;
      covered := covered || key_row.item_number;
      given := p_answers ->> key_row.item_number::text;

      IF key_row.item_status = 'annulled' THEN
        outcome := 'annulled';
        answer_key := NULL;
        n_annulled := n_annulled + 1;
      ELSE
        answer_key := upper(btrim(key_row.answer_value));
        IF answer_key NOT IN ('C', 'E') THEN
          RAISE EXCEPTION 'O gabarito do item % não está no formato certo/errado.', key_row.item_number;
        END IF;
        IF given IS NULL THEN
          outcome := 'blank';
          n_blank := n_blank + 1;
        ELSIF given = answer_key THEN
          outcome := 'correct';
          n_correct := n_correct + 1;
        ELSE
          outcome := 'wrong';
          n_wrong := n_wrong + 1;
        END IF;
      END IF;

      results := results || jsonb_build_array(jsonb_build_object(
        'item', key_row.item_number,
        'booklet', booklet,
        'answer', given,
        'key', answer_key,
        'result', outcome
      ));
    END LOOP;
  END LOOP;

  IF cardinality(covered) = 0 THEN
    RAISE EXCEPTION 'Os gabaritos selecionados não possuem itens.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM jsonb_object_keys(p_answers) k WHERE NOT (k::integer = ANY(covered))
  ) THEN
    RAISE EXCEPTION 'A folha contém itens que não pertencem aos cadernos selecionados.';
  END IF;

  INSERT INTO public.exam_sheet_attempts(
    id, user_id, exam_session_id, booklet_codes, answer_key_version_ids,
    answers, item_results, duration_seconds,
    correct_count, wrong_count, blank_count, annulled_count, net_score
  )
  VALUES (
    p_attempt, auth.uid(), p_session, p_booklets, version_ids,
    p_answers, results, p_seconds,
    n_correct, n_wrong, n_blank, n_annulled, n_correct - n_wrong
  )
  ON CONFLICT (id) DO NOTHING
  RETURNING * INTO saved;

  IF saved.id IS NULL THEN
    SELECT * INTO saved FROM public.exam_sheet_attempts
    WHERE id = p_attempt AND user_id = auth.uid();
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tentativa inválida.';
    END IF;
  END IF;

  RETURN to_jsonb(saved);
END;
$prf$;
REVOKE ALL ON FUNCTION public.submit_exam_answer_sheet(uuid, uuid, text[], jsonb, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_exam_answer_sheet(uuid, uuid, text[], jsonb, integer) TO authenticated;

-- 5. Read models da folha (0014): a resolvedora única agora pode devolver
-- uma versão anulada. O comportamento de listagem é preservado com filtro
-- explícito: só gabaritos pontuáveis ('final'/'rectified') aparecem como
-- disponíveis. Sem o filtro, uma prova com gabarito anulado apareceria
-- como corrigível.
CREATE OR REPLACE FUNCTION public.get_exam_answer_sheet_status(p_session uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.exam_sessions
    WHERE id = p_session
      AND status = 'published'
  ) THEN
    RAISE EXCEPTION 'Prova indisponível.';
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'booklet_code', akv.booklet_code,
        'key_status', akv.key_status,
        'version_number', akv.version_number,
        'reviewed_at', akv.reviewed_at,
        'item_count', (
          SELECT count(*)
          FROM public.answer_key_items i
          WHERE i.answer_key_version_id = akv.id
            AND i.item_status <> 'not_applicable'
        ),
        'item_numbers', (
          SELECT coalesce(
            jsonb_agg(i.item_number ORDER BY i.item_number),
            '[]'::jsonb
          )
          FROM public.answer_key_items i
          WHERE i.answer_key_version_id = akv.id
            AND i.item_status <> 'not_applicable'
        ),
        'annulled_count', (
          SELECT count(*)
          FROM public.answer_key_items i
          WHERE i.answer_key_version_id = akv.id
            AND i.item_status = 'annulled'
        )
      )
      ORDER BY akv.booklet_code
    ),
    '[]'::jsonb
  )
  INTO result
  FROM public.answer_key_versions akv
  WHERE akv.exam_session_id = p_session
    AND akv.key_status IN ('final', 'rectified')
    AND akv.id = public.current_reviewed_answer_key_version(
      p_session,
      akv.booklet_code
    );

  RETURN result;
END;
$prf$;

REVOKE ALL ON FUNCTION public.get_exam_answer_sheet_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_exam_answer_sheet_status(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_exam_sheet_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  sessions_json jsonb;
  attempts_json jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada.';
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'contest_code', s.contest_code,
        'contest_name', s.contest_name,
        'board', s.board,
        'exam_year', s.exam_year,
        'phase', s.phase,
        'session_date', s.session_date
      )
      ORDER BY s.exam_year DESC
    ),
    '[]'::jsonb
  )
  INTO sessions_json
  FROM public.exam_sessions s
  WHERE s.status = 'published'
    AND EXISTS (
      SELECT 1
      FROM public.answer_key_versions akv
      WHERE akv.exam_session_id = s.id
        AND akv.key_status IN ('final', 'rectified')
        AND akv.id = public.current_reviewed_answer_key_version(
          s.id,
          akv.booklet_code
        )
    );

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', a.id,
        'exam_session_id', a.exam_session_id,
        'booklet_codes', a.booklet_codes,
        'correct_count', a.correct_count,
        'wrong_count', a.wrong_count,
        'blank_count', a.blank_count,
        'annulled_count', a.annulled_count,
        'net_score', a.net_score,
        'duration_seconds', a.duration_seconds,
        'submitted_at', a.submitted_at
      )
      ORDER BY a.submitted_at DESC
    ),
    '[]'::jsonb
  )
  INTO attempts_json
  FROM (
    SELECT *
    FROM public.exam_sheet_attempts
    WHERE user_id = auth.uid()
    ORDER BY submitted_at DESC
    LIMIT 50
  ) a;

  RETURN jsonb_build_object(
    'sessions', sessions_json,
    'attempts', attempts_json
  );
END;
$prf$;

REVOKE ALL ON FUNCTION public.get_exam_sheet_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_exam_sheet_overview() TO authenticated;

-- 6. Amarra as duas representações da resposta certa na origem.
-- Até aqui o trigger da 0011 só verificava presença (respondido exige índice,
-- anulado proíbe índice). Para questões certo/errado, o valor oficial (C/E)
-- e o índice normalizado são a mesma resposta em duas representações:
-- C é sempre 0 e E é sempre 1 nas opções ['Certo','Errado']. Uma edição
-- manual que dessincronizasse os dois faria o caminho A e o caminho B
-- corrigirem a mesma questão de formas diferentes. Questões de múltipla
-- escolha e itens sem questão vinculada não são afetados: o guarda não
-- assume nada sobre outros formatos.
CREATE OR REPLACE FUNCTION public.validate_answer_key_item_correct_index()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $prf$
DECLARE
  option_count integer;
  option_list text[];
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
      SELECT cardinality(options), options
        INTO option_count, option_list
      FROM public.practice_questions
      WHERE id = NEW.question_id;

      IF option_count IS NULL OR NEW.correct_index >= option_count THEN
        RAISE EXCEPTION 'Índice de resposta fora das alternativas da questão.';
      END IF;

      IF option_list = ARRAY['Certo', 'Errado'] THEN
        IF NEW.answer_value IS NULL
          OR NEW.answer_value NOT IN ('C', 'E')
          OR (NEW.answer_value = 'C') <> (NEW.correct_index = 0) THEN
          RAISE EXCEPTION 'O valor oficial (C/E) não corresponde ao índice da resposta correta.';
        END IF;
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
