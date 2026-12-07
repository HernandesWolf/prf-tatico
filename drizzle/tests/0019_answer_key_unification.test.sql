\set ON_ERROR_STOP on

-- 0019: unificação da correção pelo gabarito versionado.
-- Caso crítico: duas versões sucessivas do mesmo gabarito (final -> retificada,
-- com anulação). Tentativas antigas mantêm a versão usada; tentativas novas usam
-- a versão vigente; a folha usa a versão vigente; a guarda C/E impede
-- dessincronizar correct_index e answer_value.
-- Execução: depois de 0013-0018, no mesmo banco descartável (usa UUIDs próprios,
-- sem depender dos dados dos testes anteriores).

create or replace function t_as(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub',u,false); end $$;
grant execute on function t_as(text) to authenticated;

-- Usuários e perfil (conflito ignorado para permitir reexecução no mesmo banco).
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-0000000000d1','ed19@x'),
 ('00000000-0000-0000-0000-0000000000d2','u19@x')
on conflict (id) do nothing;
insert into public.profiles(id,email) values
 ('00000000-0000-0000-0000-0000000000d2','u19@x')
on conflict (id) do nothing;
insert into public.user_roles(user_id,role) values
 ('00000000-0000-0000-0000-0000000000d1','admin')
on conflict do nothing;

-- Prova PRF 2021 publicada, caderno A, documento do caderno e gabarito final.
insert into public.exam_sessions(id,contest_code,contest_name,board,exam_year,phase,session_label,status,reviewed_by,reviewed_at) values
 ('33333333-3333-3333-3333-333333333333','PRF','PRF','Cebraspe',2021,'prova_objetiva','prova_objetiva_0019','published','00000000-0000-0000-0000-0000000000d1',now());
insert into public.exam_documents(id,exam_session_id,document_kind,booklet_code,title,source_url,rights_status,rights_evidence,publication_status,reviewed_by,reviewed_at) values
 ('44444444-4444-4444-4444-444444444444','33333333-3333-3333-3333-333333333333','question_booklet','A','Caderno A','https://x.org/caderno.pdf','reference_only','oficial','published','00000000-0000-0000-0000-0000000000d1',now()),
 ('55555555-5555-5555-5555-555555555555','33333333-3333-3333-3333-333333333333','answer_key_final','A','Gabarito definitivo','https://x.org/g.pdf','reference_only','oficial','registered',NULL,NULL);
insert into public.practice_questions(id,user_id,prompt,options,correct_index,explanation,subject,topic,question_type,difficulty,board,exam_year,source,rights,editorial_status,origin_type,edital_code,reviewed_by,reviewed_at,rights_evidence) values
 ('77777777-7777-7777-7777-777777777771',NULL,'Item 1: certo ou errado?',ARRAY['Certo','Errado'],0,'Fundamento v1','Língua Portuguesa','Interpretação','certo_errado','media','Cebraspe',2021,'Prova PRF 2021','propria','published','platform_authored','PRF-2021','00000000-0000-0000-0000-0000000000d1',now(),'Prova PRF 2021 — questão autoral da plataforma, revisão editorial registrada no teste.'),
 ('77777777-7777-7777-7777-777777777772',NULL,'Item 2: certo ou errado?',ARRAY['Certo','Errado'],0,'Fundamento v1','Língua Portuguesa','Interpretação','certo_errado','media','Cebraspe',2021,'Prova PRF 2021','propria','published','platform_authored','PRF-2021','00000000-0000-0000-0000-0000000000d1',now(),'Prova PRF 2021 — questão autoral da plataforma, revisão editorial registrada no teste.'),
 ('77777777-7777-7777-7777-777777777773',NULL,'Item 3: certo ou errado?',ARRAY['Certo','Errado'],0,'Fundamento v1','Língua Portuguesa','Interpretação','certo_errado','media','Cebraspe',2021,'Prova PRF 2021','propria','published','platform_authored','PRF-2021','00000000-0000-0000-0000-0000000000d1',now(),'Prova PRF 2021 — questão autoral da plataforma, revisão editorial registrada no teste.'),
 ('77777777-7777-7777-7777-777777777774',NULL,'Item 4: múltipla escolha?',ARRAY['A','B','C','D'],2,'Fundamento v1','Matemática','Aritmética','multipla_escolha','media','Cebraspe',2021,'Prova PRF 2021','propria','published','platform_authored','PRF-2021','00000000-0000-0000-0000-0000000000d1',now(),'Prova PRF 2021 — questão autoral da plataforma, revisão editorial registrada no teste.');
insert into public.exam_document_questions(document_id,question_id,item_number) values
 ('44444444-4444-4444-4444-444444444444','77777777-7777-7777-7777-777777777771',1),
 ('44444444-4444-4444-4444-444444444444','77777777-7777-7777-7777-777777777772',2),
 ('44444444-4444-4444-4444-444444444444','77777777-7777-7777-7777-777777777773',3),
 ('44444444-4444-4444-4444-444444444444','77777777-7777-7777-7777-777777777774',4);

-- Editorial: rascunho v1 (final) + publicação.
select t_as('00000000-0000-0000-0000-0000000000d1');
set role authenticated;
select draft_answer_key_version('33333333-3333-3333-3333-333333333333','A','[{"item":1,"value":"C"},{"item":2,"value":"E"},{"item":3,"value":"C"}]','v1') as draft \gset
select (:'draft'::jsonb->>'version_id')::uuid as vid1 \gset
-- Liga os itens do rascunho v1 às questões antes de publicar (após publicar
-- os itens ficam imutáveis). Sem o vínculo, a resolvedora não encontra o item.
update answer_key_items set question_id='77777777-7777-7777-7777-777777777771' where answer_key_version_id=:'vid1' and item_number=1;
update answer_key_items set question_id='77777777-7777-7777-7777-777777777772' where answer_key_version_id=:'vid1' and item_number=2;
update answer_key_items set question_id='77777777-7777-7777-7777-777777777773' where answer_key_version_id=:'vid1' and item_number=3;
select publish_answer_key_version(:'vid1');
select (key_status='final' and is_current and reviewed_at is not null) as v1_final_vigente from answer_key_versions where id=:'vid1';

-- A resolvedora única devolve a v1 para a questão 1 (Certo = índice 0).
reset role;
select resolved_correct_index=0 and resolved_version_id=:'vid1' as resolve_v1_ok from resolve_current_answer_key_item('77777777-7777-7777-7777-777777777771');

-- Aluno resolve com a v1 vigente: item 1 Certo = acerto; item 2 Certo = erro.
select t_as('00000000-0000-0000-0000-0000000000d2');
set role authenticated;
select submit_practice_answer('77777777-7777-7777-7777-777777777771',0,30,NULL,'88888888-8888-8888-8888-888888888881') as r1 \gset
select (:'r1'::jsonb->>'is_correct')::boolean and (:'r1'::jsonb->>'answer_key_version_id')::uuid=:'vid1' as tentativa1_v1_correta;
select submit_practice_answer('77777777-7777-7777-7777-777777777772',0,30,NULL,'88888888-8888-8888-8888-888888888882') as r2 \gset
select (:'r2'::jsonb->>'is_correct')::boolean=false and (:'r2'::jsonb->>'answer_key_version_id')::uuid=:'vid1' as tentativa2_v1_errada;
select count(*)=1 as erro_no_caderno from error_notebook where user_id='00000000-0000-0000-0000-0000000000d2' and question_id='77777777-7777-7777-7777-777777777772';
select count(*)=1 as flashcard_criado from review_cards where user_id='00000000-0000-0000-0000-0000000000d2' and question_id='77777777-7777-7777-7777-777777777772';
select reveal_practice_answer('77777777-7777-7777-7777-777777777771','88888888-8888-8888-8888-888888888881') as rv1 \gset
select (:'rv1'::jsonb->>'correct_index')::int=0 as revelacao_v1_ok;

-- Editorial: retificação. Novo documento-fonte retificado, rascunho v2 e publicação.
-- Item 1 muda C -> E; item 3 é anulado.
reset role;
insert into public.exam_documents(id,exam_session_id,document_kind,booklet_code,title,source_url,rights_status,rights_evidence,publication_status) values
 ('66666666-6666-6666-6666-666666666666','33333333-3333-3333-3333-333333333333','answer_key_rectified','A','Gabarito retificado','https://x.org/gr.pdf','reference_only','oficial','registered');
select t_as('00000000-0000-0000-0000-0000000000d1');
set role authenticated;
select draft_answer_key_version('33333333-3333-3333-3333-333333333333','A','[{"item":1,"value":"E"},{"item":2,"value":"E"},{"item":3,"value":"X"}]','v2 retificada') as draft2 \gset
select (:'draft2'::jsonb->>'version_id')::uuid as vid2 \gset
-- Liga os itens do rascunho v2 às questões antes de publicar (o item 3,
-- anulado, também precisa do vínculo para a resolvedora bloqueá-lo).
update answer_key_items set question_id='77777777-7777-7777-7777-777777777771' where answer_key_version_id=:'vid2' and item_number=1;
update answer_key_items set question_id='77777777-7777-7777-7777-777777777772' where answer_key_version_id=:'vid2' and item_number=2;
update answer_key_items set question_id='77777777-7777-7777-7777-777777777773' where answer_key_version_id=:'vid2' and item_number=3;
select publish_answer_key_version(:'vid2');
select (key_status='rectified' and is_current) as v2_retificada_vigente from answer_key_versions where id=:'vid2';
select (is_current=false and reviewed_at is not null) as v1_preservada_nao_vigente from answer_key_versions where id=:'vid1';

-- A resolvedora única agora devolve a v2 para a questão 1 (Errado = índice 1).
reset role;
select resolved_correct_index=1 and resolved_version_id=:'vid2' as resolve_v2_ok from resolve_current_answer_key_item('77777777-7777-7777-7777-777777777771');

-- A MESMA resposta (Certo) no item 1 agora é erro, e a tentativa fica pinada na v2.
-- A tentativa antiga continua pinada na v1 e a revelação dela não muda.
select t_as('00000000-0000-0000-0000-0000000000d2');
set role authenticated;
select submit_practice_answer('77777777-7777-7777-7777-777777777771',0,30,NULL,'88888888-8888-8888-8888-888888888883') as r3 \gset
select (:'r3'::jsonb->>'is_correct')::boolean=false and (:'r3'::jsonb->>'answer_key_version_id')::uuid=:'vid2' as tentativa3_v2_errada;
select reveal_practice_answer('77777777-7777-7777-7777-777777777771','88888888-8888-8888-8888-888888888881') as rv1b \gset
select (:'rv1b'::jsonb->>'correct_index')::int=0 as revelacao_antiga_pinada_v1;
select reveal_practice_answer('77777777-7777-7777-7777-777777777771','88888888-8888-8888-8888-888888888883') as rv3 \gset
select (:'rv3'::jsonb->>'correct_index')::int=1 as revelacao_nova_v2;
select (answer_key_version_id=:'vid1') as tentativa1_ainda_v1 from question_attempts where id='88888888-8888-8888-8888-888888888881';

-- Item 3 anulado na v2: a submissão é bloqueada.
do $$ begin perform submit_practice_answer('77777777-7777-7777-7777-777777777773',0,30,NULL,'88888888-8888-8888-8888-888888888884'); raise exception 'deveria falhar'; exception when others then if sqlerrm='deveria falhar' then raise; end if; raise notice 'OK item anulado bloqueado: %',sqlerrm; end $$;

-- Folha de respostas usa a versão vigente (v2): 1=E certo, 2=E certo, 3 anulado => net 2.
select submit_exam_answer_sheet('88888888-8888-8888-8888-888888888885','33333333-3333-3333-3333-333333333333',array['A'],'{"1":"E","2":"E","3":"C"}',60) as s \gset
select (:'s'::jsonb->>'correct_count')::int=2 and (:'s'::jsonb->>'wrong_count')::int=0 and (:'s'::jsonb->>'blank_count')::int=0 and (:'s'::jsonb->>'annulled_count')::int=1 and (:'s'::jsonb->>'net_score')::int=2 as folha_v2_ok;
select (:'s'::jsonb->'answer_key_version_ids'->>0)::uuid=:'vid2' as folha_pinada_v2;

-- Status da prova lista só o gabarito pontuável (v2 retificada).
select get_exam_answer_sheet_status('33333333-3333-3333-3333-333333333333') as st \gset
select jsonb_array_length(:'st'::jsonb)=1 and (:'st'::jsonb->0->>'key_status')='rectified' and (:'st'::jsonb->0->>'annulled_count')='1' and (:'st'::jsonb->0->'item_numbers')='[1, 2, 3]'::jsonb as status_v2_ok;

-- Guarda C/E: rascunho v3 (nunca publicado) com itens 1 (C/E) e 4 (múltipla escolha).
select t_as('00000000-0000-0000-0000-0000000000d1');
select draft_answer_key_version('33333333-3333-3333-3333-333333333333','A','[{"item":1,"value":"C"},{"item":4,"value":"C"}]','v3 rascunho') as draft3 \gset
select (:'draft3'::jsonb->>'version_id')::uuid as vid3 \gset
select (is_current=false and reviewed_at is null) as v3_rascunho_nao_vigente from answer_key_versions where id=:'vid3';
reset role;
update answer_key_items set question_id='77777777-7777-7777-7777-777777777771' where answer_key_version_id=:'vid3' and item_number=1;
update answer_key_items set question_id='77777777-7777-7777-7777-777777777774' where answer_key_version_id=:'vid3' and item_number=4;
-- Múltipla escolha não é amarrada a C/E: trocar o índice do item 4 funciona.
update answer_key_items set correct_index=2 where answer_key_version_id=:'vid3' and item_number=4;
select correct_index=2 as multipla_escolha_livre from answer_key_items where answer_key_version_id=:'vid3' and item_number=4;
-- psql não interpola :'vid3' dentro de DO $$ ... $$; passamos o valor por uma configuração de sessão.
select set_config('test.vid3', :'vid3', false);
-- Certo/errado: trocar o índice do item 1 para 1 com valor C deve falhar.
do $$ begin update answer_key_items set correct_index=1 where answer_key_version_id=current_setting('test.vid3')::uuid and item_number=1; raise exception 'deveria falhar'; exception when others then if sqlerrm='deveria falhar' then raise; end if; raise notice 'OK guarda C/E no update: %',sqlerrm; end $$;
-- Inserir item dessincronizado (C com índice 1) na questão 2 também deve falhar.
do $$ begin insert into answer_key_items(answer_key_version_id,item_number,question_id,answer_value,correct_index,item_status) values (current_setting('test.vid3')::uuid,2,'77777777-7777-7777-7777-777777777772','C',1,'answered'); raise exception 'deveria falhar'; exception when others then if sqlerrm='deveria falhar' then raise; end if; raise notice 'OK guarda C/E no insert: %',sqlerrm; end $$;
-- Inserir o mesmo item sincronizado (C com índice 0) funciona.
insert into answer_key_items(answer_key_version_id,item_number,question_id,answer_value,correct_index,item_status) values (:'vid3',2,'77777777-7777-7777-7777-777777777772','C',0,'answered');
select count(*)=3 as v3_itens_ok from answer_key_items where answer_key_version_id=:'vid3';
-- A v3 nunca publicada não muda a versão vigente.
select resolved_version_id=:'vid2' as vigente_ainda_v2 from resolve_current_answer_key_item('77777777-7777-7777-7777-777777777771');

select 'OK: correção unificada pelo gabarito versionado' as result;
