-- Folha de respostas de provas históricas (ex.: PRF 2021, Cebraspe certo/errado).
-- O candidato resolve o caderno oficial pelo link da fonte e registra as marcações aqui.
-- A correção acontece somente no servidor, contra versões de gabarito revisadas e vigentes;
-- o candidato nunca lê answer_key_items diretamente (política editorial de 0009).
-- Keep 0009–0012 immutable: esta migration só adiciona tabela e funções.

CREATE TABLE public.exam_sheet_attempts (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exam_session_id uuid NOT NULL REFERENCES public.exam_sessions(id) ON DELETE RESTRICT,
  booklet_codes text[] NOT NULL CHECK (cardinality(booklet_codes) BETWEEN 1 AND 10),
  answer_key_version_ids uuid[] NOT NULL,
  answers jsonb NOT NULL CHECK (jsonb_typeof(answers) = 'object'),
  item_results jsonb NOT NULL CHECK (jsonb_typeof(item_results) = 'array'),
  duration_seconds integer NOT NULL CHECK (duration_seconds BETWEEN 0 AND 86400),
  correct_count integer NOT NULL CHECK (correct_count >= 0),
  wrong_count integer NOT NULL CHECK (wrong_count >= 0),
  blank_count integer NOT NULL CHECK (blank_count >= 0),
  annulled_count integer NOT NULL CHECK (annulled_count >= 0),
  net_score integer NOT NULL,
  scoring_rule text NOT NULL DEFAULT 'cebraspe_certo_errado_v1',
  submitted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX exam_sheet_attempts_user_idx
  ON public.exam_sheet_attempts(user_id, exam_session_id, submitted_at DESC);

ALTER TABLE public.exam_sheet_attempts ENABLE ROW LEVEL SECURITY;

-- Escrita somente pela função de correção; leitura e exclusão pelo próprio candidato.
GRANT SELECT, DELETE ON public.exam_sheet_attempts TO authenticated;
GRANT ALL ON public.exam_sheet_attempts TO service_role;

CREATE POLICY exam_sheet_attempts_owner_read
  ON public.exam_sheet_attempts FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY exam_sheet_attempts_owner_delete
  ON public.exam_sheet_attempts FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Versão de gabarito vigente e revisada de um caderno, nas mesmas condições usadas em 0011.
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
    AND akv.key_status IN ('final', 'rectified')
$prf$;
REVOKE ALL ON FUNCTION public.current_reviewed_answer_key_version(uuid, text) FROM PUBLIC, anon, authenticated;

-- Disponibilidade da correção por caderno, sem expor respostas.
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
    SELECT 1 FROM public.exam_sessions WHERE id = p_session AND status = 'published'
  ) THEN
    RAISE EXCEPTION 'Prova indisponível.';
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'booklet_code', akv.booklet_code,
      'key_status', akv.key_status,
      'version_number', akv.version_number,
      'reviewed_at', akv.reviewed_at,
      'item_count', (SELECT count(*) FROM public.answer_key_items i
                     WHERE i.answer_key_version_id = akv.id
                       AND i.item_status <> 'not_applicable'),
      'item_numbers', (SELECT coalesce(jsonb_agg(i.item_number ORDER BY i.item_number), '[]'::jsonb)
                       FROM public.answer_key_items i
                       WHERE i.answer_key_version_id = akv.id
                         AND i.item_status <> 'not_applicable'),
      'annulled_count', (SELECT count(*) FROM public.answer_key_items i
                         WHERE i.answer_key_version_id = akv.id
                           AND i.item_status = 'annulled')
    ) ORDER BY akv.booklet_code), '[]'::jsonb)
  INTO result
  FROM public.answer_key_versions akv
  WHERE akv.exam_session_id = p_session
    AND akv.id = public.current_reviewed_answer_key_version(p_session, akv.booklet_code);

  RETURN result;
END;
$prf$;
REVOKE ALL ON FUNCTION public.get_exam_answer_sheet_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_exam_answer_sheet_status(uuid) TO authenticated;

-- Correção idempotente da folha de respostas.
-- Regra cebraspe_certo_errado_v1: concordância com o gabarito +1, discordância -1, branco 0.
-- Itens anulados não somam nem subtraem aqui e são contados à parte; o tratamento oficial
-- de itens anulados deve ser conferido no edital de cada concurso.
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

-- Editorial: registra a transcrição de um gabarito certo/errado como versão em rascunho.
-- p_items: [{"item": 9, "value": "C" | "E" | "X"}], onde X = item anulado.
CREATE OR REPLACE FUNCTION public.draft_answer_key_version(
  p_session uuid,
  p_booklet text,
  p_items jsonb,
  p_notes text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  source_doc public.exam_documents;
  new_version public.answer_key_versions;
  next_number integer;
  entry jsonb;
  item_no integer;
  item_value text;
  inserted integer := 0;
BEGIN
  IF auth.uid() IS NULL
    OR NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator')) THEN
    RAISE EXCEPTION 'Acesso restrito à equipe editorial.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
    OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 1000 THEN
    RAISE EXCEPTION 'Informe os itens do gabarito.';
  END IF;

  SELECT * INTO source_doc
  FROM public.exam_documents
  WHERE exam_session_id = p_session
    AND booklet_code = p_booklet
    AND document_kind IN ('answer_key_final', 'answer_key_rectified')
  ORDER BY (document_kind = 'answer_key_rectified') DESC, version_number DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Não há documento de gabarito definitivo registrado para o caderno %.', p_booklet;
  END IF;

  SELECT coalesce(max(version_number), 0) + 1 INTO next_number
  FROM public.answer_key_versions
  WHERE exam_session_id = p_session AND booklet_code = p_booklet;

  INSERT INTO public.answer_key_versions(
    exam_session_id, booklet_code, version_number, key_status,
    source_document_id, is_current, notes
  )
  VALUES (
    p_session, p_booklet, next_number,
    CASE WHEN source_doc.document_kind = 'answer_key_rectified' THEN 'rectified' ELSE 'final' END,
    source_doc.id, false, NULLIF(btrim(p_notes), '')
  )
  RETURNING * INTO new_version;

  FOR entry IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    IF jsonb_typeof(entry -> 'item') <> 'number' OR jsonb_typeof(entry -> 'value') <> 'string' THEN
      RAISE EXCEPTION 'Item de gabarito malformado.';
    END IF;
    item_no := (entry ->> 'item')::integer;
    item_value := upper(btrim(entry ->> 'value'));
    IF item_no NOT BETWEEN 1 AND 1000 OR item_value NOT IN ('C', 'E', 'X') THEN
      RAISE EXCEPTION 'Item % com valor inválido.', entry ->> 'item';
    END IF;

    INSERT INTO public.answer_key_items(
      answer_key_version_id, item_number, answer_value, correct_index, item_status, source_note
    )
    VALUES (
      new_version.id,
      item_no,
      CASE WHEN item_value = 'X' THEN NULL ELSE item_value END,
      CASE item_value WHEN 'C' THEN 0 WHEN 'E' THEN 1 ELSE NULL END,
      CASE WHEN item_value = 'X' THEN 'annulled' ELSE 'answered' END,
      'Transcrição editorial do documento-fonte; conferir antes de publicar.'
    );
    inserted := inserted + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'version_id', new_version.id,
    'version_number', new_version.version_number,
    'key_status', new_version.key_status,
    'items', inserted,
    'source_url', source_doc.source_url
  );
END;
$prf$;
REVOKE ALL ON FUNCTION public.draft_answer_key_version(uuid, text, jsonb, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.draft_answer_key_version(uuid, text, jsonb, text) TO authenticated;

-- Editorial: o revisor confirma a conferência com o documento oficial e torna a versão vigente.
-- Também marca o documento-fonte como revisado e publica os metadados da prova, se ainda em rascunho.
CREATE OR REPLACE FUNCTION public.publish_answer_key_version(p_version uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $prf$
DECLARE
  target public.answer_key_versions;
  item_total integer;
BEGIN
  IF auth.uid() IS NULL
    OR NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator')) THEN
    RAISE EXCEPTION 'Acesso restrito à equipe editorial.';
  END IF;

  SELECT * INTO target FROM public.answer_key_versions WHERE id = p_version FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Versão de gabarito inexistente.';
  END IF;
  IF target.reviewed_at IS NOT NULL THEN
    RAISE EXCEPTION 'Esta versão já foi revisada.';
  END IF;

  SELECT count(*) INTO item_total FROM public.answer_key_items WHERE answer_key_version_id = target.id;
  IF item_total = 0 THEN
    RAISE EXCEPTION 'A versão não possui itens.';
  END IF;

  UPDATE public.exam_documents
     SET publication_status = 'reviewed', reviewed_by = auth.uid(), reviewed_at = now()
   WHERE id = target.source_document_id
     AND publication_status = 'registered';

  UPDATE public.exam_sessions
     SET status = 'published', reviewed_by = auth.uid(), reviewed_at = now()
   WHERE id = target.exam_session_id
     AND status = 'draft';

  UPDATE public.answer_key_versions
     SET is_current = false
   WHERE exam_session_id = target.exam_session_id
     AND booklet_code = target.booklet_code
     AND is_current = true;

  UPDATE public.answer_key_versions
     SET reviewed_by = auth.uid(), reviewed_at = now(), published_at = now(), is_current = true
   WHERE id = target.id;

  RETURN jsonb_build_object('version_id', target.id, 'items', item_total);
END;
$prf$;
REVOKE ALL ON FUNCTION public.publish_answer_key_version(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publish_answer_key_version(uuid) TO authenticated;

-- Visão geral para o aluno: provas publicadas com gabarito vigente e histórico próprio.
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

  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id,
      'contest_code', s.contest_code,
      'contest_name', s.contest_name,
      'board', s.board,
      'exam_year', s.exam_year,
      'phase', s.phase,
      'session_date', s.session_date
    ) ORDER BY s.exam_year DESC), '[]'::jsonb)
  INTO sessions_json
  FROM public.exam_sessions s
  WHERE s.status = 'published'
    AND EXISTS (
      SELECT 1 FROM public.answer_key_versions akv
      WHERE akv.exam_session_id = s.id
        AND akv.id = public.current_reviewed_answer_key_version(s.id, akv.booklet_code)
    );

  SELECT coalesce(jsonb_agg(jsonb_build_object(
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
    ) ORDER BY a.submitted_at DESC), '[]'::jsonb)
  INTO attempts_json
  FROM (
    SELECT * FROM public.exam_sheet_attempts
    WHERE user_id = auth.uid()
    ORDER BY submitted_at DESC
    LIMIT 50
  ) a;

  RETURN jsonb_build_object('sessions', sessions_json, 'attempts', attempts_json);
END;
$prf$;
REVOKE ALL ON FUNCTION public.get_exam_sheet_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_exam_sheet_overview() TO authenticated;
