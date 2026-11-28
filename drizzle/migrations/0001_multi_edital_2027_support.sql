ALTER TABLE public.edital_references
  ADD COLUMN IF NOT EXISTS cycle_type TEXT NOT NULL DEFAULT 'historico';

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS active_edital_code TEXT NOT NULL DEFAULT 'PRF-2027-BASE';

INSERT INTO public.edital_references (code, title, institution, board, year, is_historical_reference, cycle_type, disclaimer)
VALUES
  (
    'PRF-2027-BASE',
    'Ciclo PRF 2027+ — Base Consolidada Multi-Editais (Pré-Edital)',
    'Polícia Rodoviária Federal',
    'Referência Multi-Bancas (Histórico CEBRASPE)',
    2027,
    false,
    'ciclo_futuro',
    'Estrutura consolidada a partir de todos os concursos anteriores da PRF (2009, 2013, 2018 e 2021) para preparação contínua aos certames de 2027 em diante. Será atualizada assim que novos editais oficiais forem publicados.'
  ),
  (
    'PRF-2018',
    'Edital PRF 2018/2019 — Policial Rodoviário Federal (Referência Histórica)',
    'Polícia Rodoviária Federal',
    'CEBRASPE',
    2018,
    true,
    'historico',
    'Referência histórica do Edital nº 1 — PRF, de 27 de novembro de 2018 (prova aplicada em 2019). Utilizada para análise evolutiva e comparativa de disciplinas e cobranças.'
  ),
  (
    'PRF-2013',
    'Edital PRF 2013 — Policial Rodoviário Federal (Referência Histórica)',
    'Polícia Rodoviária Federal',
    'CESPE/UnB (CEBRASPE)',
    2013,
    true,
    'historico',
    'Referência histórica do Edital nº 1 — PRF, de 11 de junho de 2013. Utilizada para análise comparativa de base programática e evolução histórica do certame.'
  )
ON CONFLICT (code) DO NOTHING;

-- Clone the consolidated 54-item verticalized matrix into PRF-2027-BASE so users starting on 2027+ have the full verticalized syllabus ready immediately
WITH base_2027 AS (
  SELECT id FROM public.edital_references WHERE code = 'PRF-2027-BASE' LIMIT 1
),
ref_2021 AS (
  SELECT id FROM public.edital_references WHERE code = 'PRF-2021' LIMIT 1
)
INSERT INTO public.edital_items (
  edital_id, block_name, subject_name, subject_code, topic_code, topic_title, subtopic_title, weight_priority, display_order
)
SELECT
  base_2027.id,
  ei.block_name,
  ei.subject_name,
  ei.subject_code,
  ei.topic_code,
  ei.topic_title,
  ei.subtopic_title,
  ei.weight_priority,
  ei.display_order
FROM public.edital_items ei
CROSS JOIN base_2027
CROSS JOIN ref_2021
WHERE ei.edital_id = ref_2021.id
ON CONFLICT (edital_id, topic_code) DO NOTHING;
