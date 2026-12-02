\set ON_ERROR_STOP on

-- Two private catalogs ensure the RPC follows the caller's RLS visibility.
insert into public.practice_questions
  (id,user_id,prompt,options,correct_index,explanation,subject,topic,question_type,difficulty,board,source,rights,edital_code,origin_type,editorial_status,created_at,tags)
values
  ('33333333-3333-3333-3333-333333333371','00000000-0000-0000-0000-0000000000b1','Questão sobre competência','{Certo,Errado}',0,'Não deve ser exposta','Direito','Competência','certo_errado','dificil','CESPE','Teste SQL','propria','PRF-2027-PAGINATION-TEST','student_private','private','2026-01-02T00:00:00Z',array['competência','administração']),
  ('33333333-3333-3333-3333-333333333372','00000000-0000-0000-0000-0000000000b1','Questão sobre legislação','{Certo,Errado}',1,'Não deve ser exposta','Legislação','CTB','certo_errado','media','CESPE','Teste SQL','propria','PRF-2027-PAGINATION-TEST','student_private','private','2026-01-03T00:00:00Z',array['trânsito']),
  ('33333333-3333-3333-3333-333333333373','00000000-0000-0000-0000-0000000000c1','Questão privada de outro aluno','{Certo,Errado}',1,'Não deve ser exposta','Direito','Privado','certo_errado','facil','CESPE','Teste SQL','propria','PRF-2027-PAGINATION-TEST','student_private','private','2026-01-04T00:00:00Z',array['isolamento']);

insert into public.question_attempts
  (id,user_id,question_id,selected_index,is_correct,duration_seconds,confidence)
values
  ('44444444-4444-4444-4444-444444444471','00000000-0000-0000-0000-0000000000b1','33333333-3333-3333-3333-333333333371',1,false,20,2);

insert into public.question_favorites(user_id,question_id)
values ('00000000-0000-0000-0000-0000000000b1','33333333-3333-3333-3333-333333333372');

set role authenticated;
select t_as('00000000-0000-0000-0000-0000000000b1');

do $$
declare
  result jsonb;
begin
  result := public.list_practice_questions_page(p_edital_code => 'PRF-2027-PAGINATION-TEST');
  if result->>'total' <> '2' or jsonb_array_length(result->'items') <> 2 then
    raise exception 'Catálogo não retornou o total/página esperados: %', result;
  end if;
  if (result->'items'->0->>'id') <> '33333333-3333-3333-3333-333333333372' then
    raise exception 'Ordenação estável por created_at/id não foi respeitada: %', result;
  end if;
  if (result->'items'->0) ? 'correct_index' or (result->'items'->0) ? 'explanation' then
    raise exception 'A RPC expôs campos do gabarito.';
  end if;

  result := public.list_practice_questions_page(p_page => 0, p_page_size => 1, p_edital_code => 'PRF-2027-PAGINATION-TEST');
  if result->>'total' <> '2' or jsonb_array_length(result->'items') <> 1
     or result->'items'->0->>'id' <> '33333333-3333-3333-3333-333333333372' then
    raise exception 'Primeira página incorreta: %', result;
  end if;
  result := public.list_practice_questions_page(p_page => 1, p_page_size => 1, p_edital_code => 'PRF-2027-PAGINATION-TEST');
  if result->>'total' <> '2' or result->'items'->0->>'id' <> '33333333-3333-3333-3333-333333333371' then
    raise exception 'Segunda página incorreta: %', result;
  end if;

  result := public.list_practice_questions_page(p_status => 'new', p_edital_code => 'PRF-2027-PAGINATION-TEST');
  if result->>'total' <> '1' or result->'items'->0->>'id' <> '33333333-3333-3333-3333-333333333372' then
    raise exception 'Filtro de não respondidas incorreto: %', result;
  end if;
  result := public.list_practice_questions_page(p_status => 'wrong', p_edital_code => 'PRF-2027-PAGINATION-TEST');
  if result->>'total' <> '1' or result->'items'->0->>'id' <> '33333333-3333-3333-3333-333333333371' then
    raise exception 'Filtro de questões erradas incorreto: %', result;
  end if;
  result := public.list_practice_questions_page(p_status => 'favorite', p_edital_code => 'PRF-2027-PAGINATION-TEST');
  if result->>'total' <> '1' or result->'items'->0->>'id' <> '33333333-3333-3333-3333-333333333372' then
    raise exception 'Filtro de favoritas incorreto: %', result;
  end if;
  result := public.list_practice_questions_page(p_search => 'competência', p_subject => 'Direito', p_difficulty => 'dificil', p_edital_code => 'PRF-2027-PAGINATION-TEST');
  if result->>'total' <> '1' then
    raise exception 'Filtros combinados/busca textual incorretos: %', result;
  end if;
end;
$$;

select t_as('00000000-0000-0000-0000-0000000000c1');
do $$
declare result jsonb;
begin
  result := public.list_practice_questions_page(p_edital_code => 'PRF-2027-PAGINATION-TEST');
  if result->>'total' <> '1'
     or result->'items'->0->>'id' <> '33333333-3333-3333-3333-333333333373' then
    raise exception 'O catálogo vazou dados entre usuários: %', result;
  end if;
end;
$$;

reset role;
do $$
begin
  if has_function_privilege('anon',
    'public.list_practice_questions_page(integer,integer,text,text,text,text,text,text,text,integer)',
    'EXECUTE') then
    raise exception 'Papel anon não deveria executar list_practice_questions_page';
  end if;
end;
$$;

select 'OK: catálogo paginado, filtrado e isolado por usuário' as result;
