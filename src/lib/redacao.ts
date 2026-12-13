// Redação discursiva: temas de TREINO autorais da plataforma, inspirados nas
// áreas de atuação da PRF. Não são temas oficiais da Cebraspe e não reproduzem
// prova ou padrão de resposta oficial (esses ficam referenciados na Biblioteca).
export interface EssayTheme {
  id: string;
  title: string;
  prompt: string;
  area: string;
}

export const ESSAY_THEMES: EssayTheme[] = [
  {
    id: "treino-seguranca-viaria",
    title: "Segurança viária e comportamento do condutor",
    prompt:
      "A partir da realidade das rodovias federais brasileiras, discuta o papel da fiscalização, da educação para o trânsito e da engenharia viária na redução de mortes, indicando limites e prioridades de cada frente.",
    area: "Legislação de Trânsito",
  },
  {
    id: "treino-fiscalizacao-tecnologia",
    title: "Tecnologia na fiscalização de trânsito",
    prompt:
      "Analise benefícios e riscos do uso de tecnologias de monitoramento e autuação nas rodovias federais, considerando eficiência, privacidade e devido processo administrativo.",
    area: "Informática e Direito Administrativo",
  },
  {
    id: "treino-direitos-humanos-abordagem",
    title: "Direitos humanos na abordagem policial",
    prompt:
      "Discuta como a atuação policial rodoviária pode conciliar firmeza no combate ao crime com respeito aos direitos e garantias fundamentais dos cidadãos abordados.",
    area: "Direitos Humanos",
  },
  {
    id: "treino-crimes-rodovias",
    title: "Enfrentamento de crimes nas rodovias federais",
    prompt:
      "Apresente os principais desafios do enfrentamento ao tráfico e ao contrabando nas rodovias federais e avalie a importância da integração entre órgãos de segurança pública.",
    area: "Direito Penal e Processual Penal",
  },
  {
    id: "treino-educacao-transito",
    title: "Educação para o trânsito como política pública",
    prompt:
      "Defenda ou critique a tese de que campanhas educativas têm impacto limitado sem fiscalização consistente, usando argumentos e exemplos da realidade brasileira.",
    area: "Ética e Cidadania",
  },
];

export interface RubricCriterion {
  id: string;
  label: string;
  description: string;
}

// Rubrica de autoavaliação de treino (0–5 por critério). Não é a grade oficial
// de correção da banca; confira o padrão de resposta oficial na Biblioteca.
export const ESSAY_RUBRIC: RubricCriterion[] = [
  {
    id: "tema",
    label: "Atendimento ao tema",
    description: "Respondeu exatamente ao que o comando pediu, sem fuga nem tangência.",
  },
  {
    id: "argumentacao",
    label: "Argumentação",
    description: "Tese clara, argumentos consistentes e exemplos pertinentes.",
  },
  {
    id: "estrutura",
    label: "Estrutura e coesão",
    description: "Introdução, desenvolvimento e conclusão articulados, com conectivos adequados.",
  },
  {
    id: "norma",
    label: "Norma culta",
    description: "Ortografia, acentuação, concordância, regência e pontuação.",
  },
  {
    id: "conclusao",
    label: "Conclusão",
    description: "Fechamento que retoma a tese e, quando cabível, aponta encaminhamentos.",
  },
];

export interface EssayStats {
  words: number;
  characters: number;
  paragraphs: number;
  typedLines: number;
  /** Estimativa de linhas manuscritas a ~65 caracteres por linha. */
  estimatedLines: number;
}

export function essayStats(body: string): EssayStats {
  const trimmed = body.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter(Boolean).length : 0;
  const typedLines = body ? body.split("\n").length : 0;
  return {
    words,
    characters: body.length,
    paragraphs,
    typedLines,
    estimatedLines: Math.ceil(body.length / 65),
  };
}

export function rubricTotal(rubric: Record<string, number>): { total: number; max: number } {
  const total = ESSAY_RUBRIC.reduce((sum, criterion) => {
    const value = rubric[criterion.id] ?? 0;
    return sum + Math.max(0, Math.min(5, value));
  }, 0);
  return { total, max: ESSAY_RUBRIC.length * 5 };
}
