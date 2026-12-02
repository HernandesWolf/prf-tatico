\set ON_ERROR_STOP on
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000000a1','ed@x'),('00000000-0000-0000-0000-0000000000b1','u1@x'),('00000000-0000-0000-0000-0000000000c1','u2@x');
insert into public.user_roles(user_id,role) values ('00000000-0000-0000-0000-0000000000a1','admin');
insert into public.exam_sessions(id,contest_code,contest_name,board,exam_year,phase,session_label) values ('11111111-1111-1111-1111-111111111111','PRF','PRF','Cebraspe',2021,'prova_objetiva','prova_objetiva');
insert into public.exam_documents(exam_session_id,document_kind,booklet_code,title,source_url,rights_status,rights_evidence) values
 ('11111111-1111-1111-1111-111111111111','answer_key_final','COMMON','Gab','https://x.org/g.pdf','reference_only','oficial');
create or replace function t_as(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub',u,false); end $$;
grant execute on function t_as(text) to authenticated;
-- editorial: rascunho + publicação
select t_as('00000000-0000-0000-0000-0000000000a1');
set role authenticated;
select draft_answer_key_version('11111111-1111-1111-1111-111111111111','COMMON','[{"item":1,"value":"C"},{"item":2,"value":"E"},{"item":3,"value":"X"},{"item":4,"value":"C"}]','t') as draft \gset
select (:'draft'::jsonb->>'version_id')::uuid as vid \gset
-- aluno não corrige antes da publicação
select t_as('00000000-0000-0000-0000-0000000000b1');
do $$ begin perform submit_exam_answer_sheet('22222222-2222-2222-2222-222222222221','11111111-1111-1111-1111-111111111111',array['COMMON'],'{"1":"C"}',10); raise exception 'deveria falhar'; exception when others then if sqlerrm='deveria falhar' then raise; end if; raise notice 'OK bloqueado antes da publicacao: %',sqlerrm; end $$;
-- aluno não publica gabarito
do $$ begin perform publish_answer_key_version((select id from answer_key_versions limit 1)); raise exception 'deveria falhar'; exception when others then if sqlerrm='deveria falhar' then raise; end if; raise notice 'OK aluno nao publica: %',sqlerrm; end $$;
select t_as('00000000-0000-0000-0000-0000000000a1');
select publish_answer_key_version(:'vid');
-- aluno 1 corrige: 1=C certo, 2=C errado, 3 anulado, 4 branco => net 0
select t_as('00000000-0000-0000-0000-0000000000b1');
select submit_exam_answer_sheet('22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111',array['COMMON'],'{"1":"C","2":"C","3":"C"}',60) as r \gset
select (:'r'::jsonb->>'correct_count')::int=1 and (:'r'::jsonb->>'wrong_count')::int=1 and (:'r'::jsonb->>'blank_count')::int=1 and (:'r'::jsonb->>'annulled_count')::int=1 and (:'r'::jsonb->>'net_score')::int=0 as score_ok;
-- idempotência
select (submit_exam_answer_sheet('22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111',array['COMMON'],'{"1":"E"}',99)->>'net_score')::int=0 as idempotent_ok;
select count(*)=1 as one_row from exam_sheet_attempts;
-- aluno 2 não vê nem reutiliza tentativa do aluno 1
select t_as('00000000-0000-0000-0000-0000000000c1');
select count(*)=0 as isolated_read from exam_sheet_attempts;
do $$ begin perform submit_exam_answer_sheet('22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111',array['COMMON'],'{}',1); raise exception 'deveria falhar'; exception when others then if sqlerrm='deveria falhar' then raise; end if; raise notice 'OK reuso de id bloqueado: %',sqlerrm; end $$;
-- aluno não lê gabarito nem insere tentativa direto
do $$ begin perform count(*) from answer_key_items; raise notice 'linhas visiveis gabarito: %',(select count(*) from answer_key_items); end $$;
do $$ begin insert into exam_sheet_attempts(id,user_id,exam_session_id,booklet_codes,answer_key_version_ids,answers,item_results,duration_seconds,correct_count,wrong_count,blank_count,annulled_count,net_score) values (gen_random_uuid(),'00000000-0000-0000-0000-0000000000c1','11111111-1111-1111-1111-111111111111',array['COMMON'],array[]::uuid[],'{}','[]',1,99,0,0,0,99); raise exception 'deveria falhar'; exception when others then if sqlerrm='deveria falhar' then raise; end if; raise notice 'OK insert direto bloqueado'; end $$;
-- marcação inválida e item fora do caderno
select t_as('00000000-0000-0000-0000-0000000000b1');
do $$ begin perform submit_exam_answer_sheet(gen_random_uuid(),'11111111-1111-1111-1111-111111111111',array['COMMON'],'{"1":"X"}',1); raise exception 'deveria falhar'; exception when others then if sqlerrm='deveria falhar' then raise; end if; raise notice 'OK marcacao invalida: %',sqlerrm; end $$;
do $$ begin perform submit_exam_answer_sheet(gen_random_uuid(),'11111111-1111-1111-1111-111111111111',array['COMMON'],'{"99":"C"}',1); raise exception 'deveria falhar'; exception when others then if sqlerrm='deveria falhar' then raise; end if; raise notice 'OK item fora do caderno: %',sqlerrm; end $$;
-- visão geral: aluno 1 vê a prova e o próprio histórico; aluno 2 não vê tentativas alheias
select t_as('00000000-0000-0000-0000-0000000000b1');
select jsonb_array_length(get_exam_sheet_overview()->'sessions')=1 and jsonb_array_length(get_exam_sheet_overview()->'attempts')=1 as overview_u1_ok;
select t_as('00000000-0000-0000-0000-0000000000c1');
select jsonb_array_length(get_exam_sheet_overview()->'attempts')=0 as overview_u2_isolated;
select (get_exam_answer_sheet_status('11111111-1111-1111-1111-111111111111')->0->'item_numbers') = '[1,2,3,4]'::jsonb as item_numbers_ok;
