import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';
import { answerSchema, questionSchema, cardSchema, errorSchema, reviewSettingsSchema } from './pedagogy-schemas';
import { scheduleReview } from './review-engine';
import historicalSourceRegistry from '../../data/catalog/prf-historical-sources.json';
export const loadPedagogy = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
 const db = context.supabase;
 const results = await Promise.all([db.from('practice_questions').select('id,prompt,options,subject,topic,question_type,difficulty,board,exam_year,source,rights,edital_code,edital_item_id,tags,created_at,origin_type,editorial_status,source_url').order('created_at',{ascending:false}), db.from('question_attempts').select('*').order('created_at',{ascending:false}), db.from('question_favorites').select('*'), db.from('error_notebook').select('*').order('last_error_at',{ascending:false}), db.from('review_cards').select('*').order('due_at'), db.from('card_reviews').select('*').order('created_at',{ascending:false}), db.from('edital_items').select('*'), db.from('edital_references').select('*').order('year',{ascending:false})]);
 for (const r of results) if (r.error) throw new Error('Não foi possível carregar seus estudos. Tente novamente.');
 return { questions: results[0].data ?? [], attempts: results[1].data ?? [], favorites: results[2].data ?? [], errors: results[3].data ?? [], cards: results[4].data ?? [], reviews: results[5].data ?? [], items: results[6].data ?? [], references: results[7].data ?? [] };
});
export const createQuestion = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v: unknown) => questionSchema.parse(v)).handler(async ({data, context}) => {
 if (data.edital_item_id) {
  const {data:item} = await context.supabase.from('edital_items').select('subject_name,edital_references(code)').eq('id',data.edital_item_id).single();
  if (!item || item.subject_name !== data.subject || item.edital_references?.code !== data.edital_code) throw new Error('O tópico deve pertencer à disciplina e ao edital selecionados.');
 }
 const {data:roles,error:roleError} = await context.supabase.from('user_roles').select('role').eq('user_id',context.userId).in('role',['admin','moderator']);
 if(roleError || !roles?.length) throw new Error('Somente a equipe editorial pode cadastrar questões no acervo.');
 const {error} = await context.supabase.from('practice_questions').insert({...data,user_id:null,created_by:context.userId,editorial_status:'draft'});
 if(error) throw new Error('Não foi possível cadastrar a questão no acervo editorial.');
 return true;
});
export const loadEditorialQuestions = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async ({context}) => {
 const {data:roles,error:roleError}=await context.supabase.from('user_roles').select('role').eq('user_id',context.userId).in('role',['admin','moderator']);
 if(roleError || !roles?.length) throw new Error('Acesso restrito à equipe editorial.');
 const {data,error}=await context.supabase.rpc('list_editorial_questions');
 if(error) throw new Error('Não foi possível carregar a fila editorial.');
 return z.array(z.record(z.string(),z.unknown())).parse(data) as unknown as Database['public']['Tables']['practice_questions']['Row'][];
});
export const transitionEditorialQuestion = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>z.object({id:z.uuid(),nextStatus:z.enum(['draft','in_review','published','rejected','retired'])}).parse(v)).handler(async ({data,context}) => {
 const {data:roles,error:roleError}=await context.supabase.from('user_roles').select('role').eq('user_id',context.userId).in('role',['admin','moderator']);
 if(roleError || !roles?.length) throw new Error('Acesso restrito à equipe editorial.');
 const {data:question,error:loadError}=await context.supabase.from('practice_questions').select('editorial_status').eq('id',data.id).is('user_id',null).single();
 if(loadError || !question) throw new Error('Questão editorial não encontrada.');
 const allowed:Record<string,string[]>={draft:['in_review'],in_review:['published','rejected'],rejected:['draft'],published:['retired']};
 if(!allowed[question.editorial_status]?.includes(data.nextStatus)) throw new Error('Transição editorial não permitida.');
 const update=data.nextStatus==='published'
  ? {editorial_status:data.nextStatus,reviewed_by:context.userId,reviewed_at:new Date().toISOString()}
  : {editorial_status:data.nextStatus};
 const {data:updated,error}=await context.supabase.from('practice_questions').update(update).eq('id',data.id).eq('editorial_status',question.editorial_status).select('id').maybeSingle();
 if(error || !updated) throw new Error(error?.message ?? 'A questão foi alterada por outra pessoa. Atualize a fila.');
 return true;
});
export const revealQuestionAnswer = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>z.object({question_id:z.uuid(),attempt_id:z.uuid()}).parse(v)).handler(async ({data,context}) => {
 const {data:answer,error}=await context.supabase.rpc('reveal_practice_answer',{p_question:data.question_id,p_attempt:data.attempt_id});
 if(error) throw new Error('O gabarito só fica disponível após uma tentativa registrada.');
 return z.object({correct_index:z.number().int().min(0).max(4),explanation:z.string()}).parse(answer);
});
export const submitAnswer = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>answerSchema.parse(v)).handler(async ({data,context}) => {
 const {data:result,error}=await context.supabase.rpc('submit_practice_response',{p_question:data.question_id,p_selected:data.selected_index,p_seconds:data.duration_seconds,...(data.confidence === null ? {} : {p_confidence:data.confidence}),p_attempt:data.attempt_id});
 if(error) throw new Error('Não foi possível registrar a resposta. Tente novamente.');
 return result;
});
export const saveError = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>z.object({id:z.uuid().nullable(),values:errorSchema,resolved:z.boolean()}).parse(v)).handler(async ({data,context})=>{
 const {error} = data.id ? await context.supabase.from('error_notebook').update({...data.values,resolved:data.resolved}).eq('id',data.id).eq('user_id',context.userId) : await context.supabase.from('error_notebook').insert({...data.values,user_id:context.userId,resolved:data.resolved});
 if(error) throw new Error('Não foi possível salvar o erro.'); return true;
});
export const saveCard = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>cardSchema.parse(v)).handler(async ({data,context})=>{
 const {error}=await context.supabase.from('review_cards').insert({...data,user_id:context.userId});
 if(error) throw new Error(error.code==='23505'?'Essa questão já possui um flashcard.':'Não foi possível criar o cartão.'); return true;
});
export const reviewCard = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>z.object({id:z.uuid(),rating:z.union([z.literal(1),z.literal(2),z.literal(3),z.literal(4)])}).parse(v)).handler(async ({data,context})=>{
 const {data:card,error}=await context.supabase.from('review_cards').select('*').eq('id',data.id).eq('user_id',context.userId).single();
 if(error || !card) throw new Error('Cartão indisponível.');
 const {data:profile}=await context.supabase.from('profiles').select('review_retention,review_max_interval').eq('id',context.userId).single();
 const next=scheduleReview(card.fsrs_card,data.rating,new Date(),Number(profile?.review_retention??.9),profile?.review_max_interval??365);
 const {error:saveError}=await context.supabase.rpc('complete_card_review',{p_card:card.id,p_version:card.version,p_rating:data.rating,p_due:next.due_at,p_state:next.fsrs_card});
 if(saveError) throw new Error('Cartão atualizado ou ainda não disponível. Recarregue a fila.'); return next.due_at;
});
export const editCard = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>z.object({id:z.uuid(),values:cardSchema.omit({question_id:true})}).parse(v)).handler(async({data,context})=>{
 const {error}=await context.supabase.from('review_cards').update(data.values).eq('id',data.id).eq('user_id',context.userId);if(error)throw new Error('Não foi possível editar o cartão.');return true;
});
export const saveReviewSettings = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>reviewSettingsSchema.parse(v)).handler(async ({data,context})=>{
 const {error}=await context.supabase.from('profiles').update(data).eq('id',context.userId); if(error) throw new Error('Não foi possível salvar as preferências.'); return true;
});
export const toggleFavorite = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>z.object({id:z.uuid(),kind:z.enum(['question','card']),value:z.boolean()}).parse(v)).handler(async({data,context})=>{
 const {error}=data.kind==='card' ? await context.supabase.from('review_cards').update({favorite:data.value}).eq('id',data.id).eq('user_id',context.userId) : data.value ? await context.supabase.from('question_favorites').insert({user_id:context.userId,question_id:data.id}) : await context.supabase.from('question_favorites').delete().eq('question_id',data.id).eq('user_id',context.userId);
 if(error) throw new Error('Não foi possível atualizar o favorito.'); return true;
});
export const deleteStudyEntry = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>z.object({id:z.uuid(),kind:z.enum(['error','card'])}).parse(v)).handler(async({data,context})=>{
 const {error}=await context.supabase.from(data.kind==='error'?'error_notebook':'review_cards').delete().eq('id',data.id).eq('user_id',context.userId); if(error) throw new Error('Não foi possível excluir.'); return true;
});

export const importHistoricalSources = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async ({context}) => {
 const {data:roles,error:roleError}=await context.supabase.from('user_roles').select('role').eq('user_id',context.userId).in('role',['admin','moderator']);
 if(roleError || !roles?.length) throw new Error('Acesso restrito à equipe editorial.');
 const p_registry = historicalSourceRegistry as unknown as Database['public']['Functions']['import_exam_source_registry']['Args']['p_registry'];
 const {data,error}=await context.supabase.rpc('import_exam_source_registry',{p_registry});
 if(error) throw new Error('Não foi possível importar as referências oficiais. Verifique se a migration 0012 foi aplicada.');
 return z.object({
  sessions_inserted:z.number().int().nonnegative(),
  documents_inserted:z.number().int().nonnegative(),
  documents_existing:z.number().int().nonnegative(),
  files_downloaded:z.literal(0),
  files_stored:z.literal(0),
  published:z.literal(0)
 }).parse(data);
});
