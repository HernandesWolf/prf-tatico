// Mapa de incidência: combina o peso real de cada disciplina na prova
// PRF 2021 (acervo, amostra de uma prova) com a presença de cada tópico
// no banco de questões publicado da plataforma.
//
// Transparência: a contagem por tópico mede o banco atual, não a prova.
// Nenhuma frequência de tópico em prova é inventada; quando houver
// classificação item a item das provas anteriores, ela entra aqui como
// fonte própria, rotulada.

export interface TopicCount {
  subject: string;
  topic: string;
  questions: number;
}

export interface IncidenceTopic extends TopicCount {
  /** Participação do tópico dentro da disciplina no banco (0–100). */
  shareOfSubject: number;
  /** Barra relativa ao tópico mais presente da disciplina (0–100). */
  barPct: number;
  /** Rótulo motivacional de presença no banco. */
  presenceLabel: "Presença alta" | "Presença média" | "Em construção";
}

export interface IncidenceDiscipline {
  subject: string;
  block: string;
  /** Itens da disciplina na prova PRF 2021. */
  examItems: number;
  /** Participação da disciplina na prova de 2021 (0–100). */
  examShare: number;
  /** Questões publicadas da disciplina no banco atual. */
  bankQuestions: number;
  topics: IncidenceTopic[];
}

export interface DisciplineWeight {
  subject: string;
  block: string;
  items: number;
  pctOfExam: number;
}

const FALLBACK_TOPIC = "Tema geral";

export function normalizeTopic(topic: string | null | undefined): string {
  const trimmed = (topic ?? "").trim();
  return trimmed.length > 0 ? trimmed : FALLBACK_TOPIC;
}

export function aggregateTopicCounts(
  rows: Array<{ subject: string; topic: string | null }>,
): TopicCount[] {
  const counts = new Map<string, TopicCount>();
  for (const row of rows) {
    const subject = row.subject.trim();
    if (!subject) continue;
    const topic = normalizeTopic(row.topic);
    const key = `${subject}\u0000${topic}`;
    const existing = counts.get(key);
    if (existing) existing.questions += 1;
    else counts.set(key, { subject, topic, questions: 1 });
  }
  return [...counts.values()];
}

function presenceLabel(shareOfSubject: number): IncidenceTopic["presenceLabel"] {
  if (shareOfSubject >= 20) return "Presença alta";
  if (shareOfSubject >= 8) return "Presença média";
  return "Em construção";
}

export function buildIncidenceMap(
  weights: DisciplineWeight[],
  topicCounts: TopicCount[],
): IncidenceDiscipline[] {
  const topicsBySubject = new Map<string, TopicCount[]>();
  for (const entry of topicCounts) {
    const list = topicsBySubject.get(entry.subject) ?? [];
    list.push(entry);
    topicsBySubject.set(entry.subject, list);
  }

  const knownSubjects = new Set(weights.map((entry) => entry.subject));
  const disciplines: IncidenceDiscipline[] = weights.map((weight) => {
    const topics = (topicsBySubject.get(weight.subject) ?? [])
      .slice()
      .sort((a, b) => b.questions - a.questions || a.topic.localeCompare(b.topic, "pt-BR"));
    const bankQuestions = topics.reduce((sum, topic) => sum + topic.questions, 0);
    const maxTopic = topics[0]?.questions ?? 0;
    return {
      subject: weight.subject,
      block: weight.block,
      examItems: weight.items,
      examShare: weight.pctOfExam,
      bankQuestions,
      topics: topics.map((topic) => {
        const shareOfSubject = bankQuestions ? (topic.questions / bankQuestions) * 100 : 0;
        return {
          ...topic,
          shareOfSubject,
          barPct: maxTopic ? (topic.questions / maxTopic) * 100 : 0,
          presenceLabel: presenceLabel(shareOfSubject),
        };
      }),
    };
  });

  // Disciplinas presentes no banco mas fora da tabela de pesos de 2021
  // aparecem ao final, sem peso de prova inventado.
  for (const [subject, topics] of topicsBySubject) {
    if (knownSubjects.has(subject)) continue;
    const sorted = topics
      .slice()
      .sort((a, b) => b.questions - a.questions || a.topic.localeCompare(b.topic, "pt-BR"));
    const bankQuestions = sorted.reduce((sum, topic) => sum + topic.questions, 0);
    const maxTopic = sorted[0]?.questions ?? 0;
    disciplines.push({
      subject,
      block: "—",
      examItems: 0,
      examShare: 0,
      bankQuestions,
      topics: sorted.map((topic) => {
        const shareOfSubject = bankQuestions ? (topic.questions / bankQuestions) * 100 : 0;
        return {
          ...topic,
          shareOfSubject,
          barPct: maxTopic ? (topic.questions / maxTopic) * 100 : 0,
          presenceLabel: presenceLabel(shareOfSubject),
        };
      }),
    });
  }

  return disciplines.sort(
    (a, b) => b.examItems - a.examItems || b.bankQuestions - a.bankQuestions,
  );
}
