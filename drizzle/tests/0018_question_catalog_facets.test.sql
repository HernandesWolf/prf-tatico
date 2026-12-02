\set ON_ERROR_STOP on
set role authenticated;
select t_as('00000000-0000-0000-0000-0000000000b1');
do $$
declare result jsonb;
begin
  result := public.list_practice_questions_page(p_edital_code => 'PRF-2027-PAGINATION-TEST');
  if jsonb_typeof(result->'facets'->'subjects') <> 'array'
     or jsonb_typeof(result->'facets'->'boards') <> 'array'
     or jsonb_typeof(result->'facets'->'years') <> 'array'
     or jsonb_typeof(result->'facets'->'editalCodes') <> 'array' then
    raise exception 'Facetas do catálogo ausentes ou inválidas: %', result->'facets';
  end if;
  if not ((result->'facets'->'subjects') @> '["Direito"]'::jsonb) then
    raise exception 'Facetas não refletem o catálogo visível ao usuário: %', result->'facets';
  end if;
  if (result->'facets'->'subjects') @> '["Privado"]'::jsonb then
    raise exception 'Facetas expuseram conteúdo privado de outro usuário: %', result->'facets';
  end if;
end;
$$;
reset role;
select 'OK: facetas do catálogo respeitam RLS' as result;
