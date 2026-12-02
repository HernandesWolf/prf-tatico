\set ON_ERROR_STOP on

-- Cada arquivo psql abre uma conexão nova: aplique o papel do cliente autenticado.
set role authenticated;

-- Usuário comum não pode consultar o catálogo editorial nem os valores do gabarito.
select t_as('00000000-0000-0000-0000-0000000000b1');

do $$
begin
  perform public.get_exam_editorial_overview();
  raise exception 'deveria falhar: aluno consultou catálogo editorial';
exception
  when others then
    if sqlerrm = 'deveria falhar: aluno consultou catálogo editorial' then
      raise;
    end if;
    if sqlerrm <> 'Acesso restrito à equipe editorial.' then
      raise;
    end if;
end;
$$;

do $$
begin
  perform public.get_answer_key_version_items(
    (select id from public.answer_key_versions limit 1)
  );
  raise exception 'deveria falhar: aluno consultou itens do gabarito';
exception
  when others then
    if sqlerrm = 'deveria falhar: aluno consultou itens do gabarito' then
      raise;
    end if;
    if sqlerrm <> 'Acesso restrito à equipe editorial.' then
      raise;
    end if;
end;
$$;

-- Admin pode consultar metadados editoriais e os itens transcritos.
select t_as('00000000-0000-0000-0000-0000000000a1');

do $$
declare
  overview_json jsonb;
  version_id uuid;
  items_json jsonb;
begin
  overview_json := public.get_exam_editorial_overview();

  if jsonb_array_length(overview_json->'sessions') <> 1
    or jsonb_array_length(overview_json->'documents') <> 1
    or jsonb_array_length(overview_json->'versions') <> 1 then
    raise exception 'Visão editorial incompleta: %', overview_json;
  end if;

  version_id := (overview_json->'versions'->0->>'id')::uuid;
  items_json := public.get_answer_key_version_items(version_id);

  if jsonb_array_length(items_json) <> 4
    or items_json->2->>'item_status' <> 'annulled'
    or items_json->0->>'answer_value' <> 'C' then
    raise exception 'Itens do gabarito não correspondem à versão: %', items_json;
  end if;
end;
$$;

select 'OK: catálogo editorial e itens protegidos por papel' as result;
