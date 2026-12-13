import { z } from "zod";
export const ERROR_CAUSES = {
  nao_classificado: "Não classificado",
  desconhecimento: "Desconhecimento",
  interpretacao: "Interpretação",
  desatencao: "Desatenção",
  esquecimento: "Esquecimento",
  confusao_conceitual: "Confusão conceitual",
  confusao_legislativa: "Confusão legislativa",
  calculo: "Cálculo",
  estrategia: "Estratégia",
  pressa: "Pressa",
  excesso_confianca: "Excesso de confiança",
} as const;
const text = (max: number) => z.string().trim().min(1, "Preencha os campos obrigatórios.").max(max);
export const questionSchema = z
  .object({
    prompt: text(12000),
    options: z.array(text(3000)).min(2).max(5),
    correct_index: z.number().int().min(0).max(4),
    explanation: text(12000),
    subject: text(150),
    topic: z.string().trim().max(300),
    question_type: z.enum(["certo_errado", "multipla_escolha"]),
    difficulty: z.enum(["facil", "media", "dificil"]),
    board: text(150),
    exam_year: z.number().int().min(1900).max(2200).nullable(),
    source: text(2000),
    source_url: z.string().trim().url().nullable(),
    origin_type: z
      .enum(["official", "adapted", "platform_authored", "ai_generated"])
      .default("platform_authored"),
    rights: z.enum(["propria", "licenciada", "publica"]),
    rights_evidence: text(4000),
    license_name: z.string().trim().max(200).nullable(),
    edital_code: text(100),
    edital_item_id: z.uuid().nullable(),
    tags: z.array(text(50)).max(20),
  })
  .refine((q) => q.correct_index < q.options.length, "Gabarito fora das alternativas.")
  .refine(
    (q) =>
      q.question_type !== "certo_errado" ||
      (q.options.length === 2 && q.options[0] === "Certo" && q.options[1] === "Errado"),
    "Certo/errado precisa das duas opções padrão.",
  )
  .refine(
    (q) => q.rights !== "licenciada" || Boolean(q.license_name?.trim()),
    "Informe a licença do conteúdo licenciado.",
  );
export const answerSchema = z.object({
  question_id: z.uuid(),
  selected_index: z.number().int().min(0).max(4),
  duration_seconds: z.number().int().min(0).max(86400),
  confidence: z.number().int().min(1).max(3).nullable(),
  attempt_id: z.uuid(),
});
export const errorSchema = z.object({
  subject: text(150),
  topic: z.string().trim().max(300),
  description: text(12000),
  cause: z.enum(
    Object.keys(ERROR_CAUSES) as [keyof typeof ERROR_CAUSES, ...(keyof typeof ERROR_CAUSES)[]],
  ),
  correction: z.string().trim().max(12000),
  reference: z.string().trim().max(2000),
  edital_code: text(100),
});
export const cardSchema = z.object({
  front: text(12000),
  back: text(16000),
  subject: text(150),
  topic: z.string().trim().max(300),
  tags: z.array(text(50)).max(20),
  question_id: z.uuid().nullable(),
});
export const reviewSettingsSchema = z.object({
  review_retention: z.number().min(0.8).max(0.97),
  review_daily_limit: z.number().int().min(5).max(100),
  review_max_interval: z.number().int().min(7).max(3650),
});
