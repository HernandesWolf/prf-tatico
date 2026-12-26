// Lógica pura da sessão curta ("Estudar agora"): assunto do dia,
// explicação para quem nunca estudou e escolha das 5 questões.

export const SESSION_SIZE = 5;

export interface Lesson {
  subject: string;
  /** Curta o bastante para caber em até 5 linhas num celular de 360px. */
  text: string;
}

/**
 * Ordem pelo peso na prova. Os nomes são os usados no banco de questões.
 * "Língua Estrangeira" fica de fora porque mistura inglês e espanhol.
 */
export const LESSONS: Lesson[] = [
  {
    subject: "Legislação de Trânsito",
    text: "São as regras das ruas e estradas: quem pode dirigir, o que é infração e quais as punições. É a matéria que mais pesa na prova.",
  },
  {
    subject: "Língua Portuguesa",
    text: "É entender o que um texto quer dizer e escrever do jeito certo: concordância, crase, pontuação e sentido das palavras.",
  },
  {
    subject: "Direito Administrativo",
    text: "São as regras de como o governo e os servidores devem agir: o que podem, o que devem e o que é proibido.",
  },
  {
    subject: "Direito Constitucional",
    text: "A Constituição é a lei mais importante do país. Aqui você vê seus direitos e como o Estado é organizado.",
  },
  {
    subject: "Direito Penal",
    text: "Diz quais atitudes são crime e qual a pena. Exemplo: furto é pegar algo de outra pessoa sem ela deixar.",
  },
  {
    subject: "Direito Processual Penal",
    text: "É o passo a passo depois de um crime: como se investiga, quem acusa e como a pessoa é julgada.",
  },
  {
    subject: "Legislação Especial",
    text: "São leis sobre temas específicos, como armas e drogas. Cada uma diz o que é proibido e o que acontece com quem descumpre.",
  },
  {
    subject: "Raciocínio Lógico-Matemático",
    text: "É resolver problemas com calma: frases do tipo “se… então”, contas, chances e sequências. Treino vale mais que decorar.",
  },
  {
    subject: "Física",
    text: "Explica o movimento: velocidade, freada, força e batida. Coisas que um policial rodoviário vê na estrada.",
  },
  {
    subject: "Informática",
    text: "É o básico do computador e da internet: programas, redes, planilhas e como se proteger de golpes e vírus.",
  },
  {
    subject: "Direitos Humanos",
    text: "São direitos de toda pessoa, como vida, liberdade e respeito. O policial precisa conhecer e proteger esses direitos.",
  },
  {
    subject: "Geopolítica",
    text: "É como os lugares e o poder se ligam: fronteiras, estradas, energia, população e a relação entre países.",
  },
];

export const MIXED_LESSON: Lesson = {
  subject: "Treino misturado",
  text: "Hoje as questões são de matérias variadas. Leia sem pressa: se não souber, chute e veja a explicação. É assim que se aprende.",
};

export function lessonFor(subject: string | null): Lesson {
  return LESSONS.find((l) => l.subject === subject) ?? MIXED_LESSON;
}

/** Nomes do edital/diagnóstico que diferem do banco de questões. */
const ALIASES: Record<string, string> = {
  "Direitos Humanos e Cidadania": "Direitos Humanos",
  "Geopolítica Brasileira": "Geopolítica",
  "Raciocínio Lógico": "Raciocínio Lógico-Matemático",
};

const canonical = (name: string) => ALIASES[name] ?? name;

/** Matérias marcadas como difíceis no plano vêm primeiro. */
export function subjectOrder(weakSubjects: string[]): string[] {
  const weak = new Set(weakSubjects.map(canonical));
  const all = LESSONS.map((l) => l.subject);
  return [...all.filter((s) => weak.has(s)), ...all.filter((s) => !weak.has(s))];
}

export function nextSubject(current: string, weakSubjects: string[]): string {
  const order = subjectOrder(weakSubjects);
  return order[(order.indexOf(current) + 1) % order.length] as string;
}

export interface SessionRecord {
  subject_name: string;
  studied_at: string;
}

const dayOf = (date: Date) => date.toDateString();

/**
 * Assunto do dia: o seguinte ao último estudado antes de hoje. Assim ele
 * não muda no meio do dia e avança a cada dia em que a pessoa estuda.
 */
export function subjectOfDay(
  sessions: SessionRecord[],
  weakSubjects: string[],
  now = new Date(),
): string {
  const order = subjectOrder(weakSubjects);
  const today = dayOf(now);
  const last = sessions
    .filter((s) => dayOf(new Date(s.studied_at)) !== today)
    .filter((s) => order.includes(canonical(s.subject_name)))
    .sort((a, b) => Date.parse(b.studied_at) - Date.parse(a.studied_at))[0];
  return last ? nextSubject(canonical(last.subject_name), weakSubjects) : (order[0] as string);
}

export function studiedToday(sessions: SessionRecord[], now = new Date()): boolean {
  return sessions.some((s) => dayOf(new Date(s.studied_at)) === dayOf(now));
}

type Fetch<T> = (filters: { subject?: string; status: "new" | "all" }) => Promise<T[]>;

/**
 * Prefere questões inéditas do assunto, completa com as já vistas e, se o
 * assunto estiver sem acervo, cai para um treino misturado.
 */
export async function pickQuestions<T extends { id: string }>(
  subject: string,
  fetchPage: Fetch<T>,
): Promise<{ subject: string | null; questions: T[] }> {
  async function fill(filter: { subject?: string }) {
    const found = await fetchPage({ ...filter, status: "new" });
    if (found.length >= SESSION_SIZE) return found.slice(0, SESSION_SIZE);
    const seen = new Set(found.map((q) => q.id));
    const older = await fetchPage({ ...filter, status: "all" });
    return [...found, ...older.filter((q) => !seen.has(q.id))].slice(0, SESSION_SIZE);
  }

  const questions = await fill({ subject });
  if (questions.length > 0) return { subject, questions };
  return { subject: null, questions: await fill({}) };
}
