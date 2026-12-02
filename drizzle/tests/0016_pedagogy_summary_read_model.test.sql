\set ON_ERROR_STOP on

-- Fixtures are inserted as the database owner; assertions run as authenticated users.
insert into public.practice_questions
  (id,user_id,prompt,options,correct_index,explanation,subject,topic,question_type,difficulty,board,source,rights,edital_code,origin_type,editorial_status)
values
  ('33333333-3333-3333-3333-333333333331','00000000-0000-0000-0000-0000000000b1','Questão de teste',array['Certo','Errado'],0,'Explicação','Português','Interpretação','certo_errado','media','Autoral','Teste SQL','propria','PRF-2027-BASE','student_private','private');

insert into public.question_attempts
  (id,user_id,question_id,selected_index,is_correct,duration_seconds,confidence)
values
  ('44444444-4444-4444-4444-444444444441','00000000-0000-0000-0000-0000000000b1','33333333-3333-3333-3333-333333333331',0,true,30,3),
  ('44444444-4444-4444-4444-444444444442','00000000-0000-0000-0000-0000000000c1','33333333-3333-3333-3333-333333333331',1,false,45,1);

insert into public.error_notebook(user_id,subject,description,occurrences,resolved)
values
  ('00000000-0000-0000-0000-0000000000b1','Português','Erro do aluno 1',2,false),
  ('00000000-0000-0000-0000-0000000000c1','Português','Erro do aluno 2',1,false);

insert into public.review_cards
  (id,user_id,front,back,subject,due_at)
values
  ('55555555-5555-5555-5555-555555555551','00000000-0000-0000-0000-0000000000b1','Frente 1','Verso 1','Português',now()-interval '1 day'),
  ('55555555-5555-5555-5555-555555555552','00000000-0000-0000-0000-0000000000c1','Frente 2','Verso 2','Português',now()+interval '1 day');

insert into public.card_reviews(user_id,card_id,rating,due_at)
values
  ('00000000-0000-0000-0000-0000000000b1','55555555-5555-5555-5555-555555555551',4,now()+interval '2 days'),
  ('00000000-0000-0000-0000-0000000000c1','55555555-5555-5555-5555-555555555552',1,now()+interval '3 days');

set role authenticated;
select t_as('00000000-0000-0000-0000-0000000000b1');

do $$
declare m jsonb;
begin
  m := public.get_pedagogy_metrics();
  if m->>'answered' <> '1' or m->>'correct' <> '1' or m->>'accuracy' <> '100'
    or m->>'seconds' <> '30' or m->>'openErrors' <> '1'
    or m->>'recurringErrors' <> '1' or m->>'dueCards' <> '1'
    or m->>'reviewed' <> '1' or m->>'recall' <> '100' then
    raise exception 'Métricas do aluno 1 incorretas: %', m;
  end if;
end;
$$;

select t_as('00000000-0000-0000-0000-0000000000c1');

do $$
declare m jsonb;
begin
  m := public.get_pedagogy_metrics();
  if m->>'answered' <> '1' or m->>'correct' <> '0' or m->>'accuracy' <> '0'
    or m->>'seconds' <> '45' or m->>'openErrors' <> '1'
    or m->>'recurringErrors' <> '0' or m->>'dueCards' <> '0'
    or m->>'reviewed' <> '1' or m->>'recall' <> '0' then
    raise exception 'Métricas do aluno 2 incorretas ou contaminadas: %', m;
  end if;
end;
$$;

reset role;
do $$
begin
  if has_function_privilege('anon','public.get_pedagogy_metrics()','EXECUTE') then
    raise exception 'Papel anon não deveria executar get_pedagogy_metrics';
  end if;
end;
$$;

select 'OK: métricas pedagógicas agregadas e isoladas por usuário' as result;
