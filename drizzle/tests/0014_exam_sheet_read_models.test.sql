\set ON_ERROR_STOP on

-- Cada arquivo é executado por uma conexão psql nova; simule o papel do cliente autenticado.
set role authenticated;

-- Executar depois de 0013_exam_answer_sheets.test.sql no mesmo banco descartável.
-- Confirma que a API expõe a numeração dos itens, mas não expõe as respostas do gabarito.

select t_as('00000000-0000-0000-0000-0000000000b1');

do $$
declare
  visible_key_items integer;
  status_json jsonb;
  overview_json jsonb;
begin
  select count(*) into visible_key_items
  from public.answer_key_items;

  if visible_key_items <> 0 then
    raise exception 'Falha de isolamento: aluno enxerga % itens do gabarito', visible_key_items;
  end if;

  status_json := public.get_exam_answer_sheet_status(
    '11111111-1111-1111-1111-111111111111'
  );

  if jsonb_array_length(status_json) <> 1 then
    raise exception 'Esperado exatamente um caderno disponível; recebido: %', status_json;
  end if;

  if status_json->0->>'item_count' <> '4'
    or status_json->0->>'annulled_count' <> '1'
    or status_json->0->'item_numbers' <> '[1, 2, 3, 4]'::jsonb then
    raise exception 'Metadados do caderno incorretos: %', status_json;
  end if;

  overview_json := public.get_exam_sheet_overview();

  if jsonb_array_length(overview_json->'sessions') <> 1 then
    raise exception 'Esperada uma prova publicada na visão geral: %', overview_json;
  end if;

  if jsonb_array_length(overview_json->'attempts') <> 1 then
    raise exception 'O aluno deveria ver somente sua tentativa: %', overview_json;
  end if;
end;
$$;

select t_as('00000000-0000-0000-0000-0000000000c1');

do $$
declare
  overview_json jsonb;
begin
  overview_json := public.get_exam_sheet_overview();

  if jsonb_array_length(overview_json->'attempts') <> 0 then
    raise exception 'Isolamento violado: segundo aluno recebeu tentativas alheias: %', overview_json;
  end if;
end;
$$;

select 'OK: status dos cadernos e isolamento do histórico' as result;
