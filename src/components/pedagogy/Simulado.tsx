import { useCallback, useEffect, useRef, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Clock, Flag, Play } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/BrandMark";
import medalhaoLobo from "@/assets/medalhao-lobo-v2.svg";
import { PrintButton } from "@/components/PrintButton";
import { revealQuestionAnswer, submitAnswer } from "@/lib/pedagogy.functions";
import type { PracticeQuestionCatalogItem } from "@/lib/pedagogy.functions";
import { questionCatalogPageQueryOptions } from "@/lib/pedagogy-queries";
import {
  buildFullExam,
  classifySimuladoFinish,
  formatClock,
  PRF_EXAM_BLUEPRINT,
  PRF_EXAM_TOTAL_ITEMS,
  blockOfSubject,
  scoreByBlock,
  scoreSimulado,
  shuffle,
  swapForeignLanguage,
  FOREIGN_LANGUAGE_LABELS,
  type ForeignLanguage,
  type FullExamCoverage,
} from "@/lib/simulado";
import { cn } from "@/lib/utils";
import { EmptyStudy, StudySelect } from "./StudyShared";

type Entry = {
  question: PracticeQuestionCatalogItem;
  /** rótulo de exibição (ex.: "Língua Estrangeira — Inglês") */
  label?: string;
  attemptId: string;
  selected: number | null;
  seconds: number;
};

type Exam = {
  entries: Entry[];
  current: number;
  /** início da exibição do item atual (epoch ms) */
  shownAt: number;
  /** fim do tempo de prova (epoch ms) */
  endsAt: number;
  finished: boolean;
  mode?: "prova-completa" | "treino-focado";
  coverage?: FullExamCoverage[];
  foreignLanguage?: ForeignLanguage;
  viewMode?: "caderno-aberto" | "item-a-item";
};

type Correction = {
  isCorrect: boolean;
  correctIndex: number;
  explanation: string;
};

// O rascunho fica só nesta aba, para um F5 não derrubar a prova.
function loadDraft(key: string): Exam | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Exam) : null;
  } catch {
    return null;
  }
}

function saveDraft(key: string, exam: Exam | null) {
  try {
    if (exam) window.sessionStorage.setItem(key, JSON.stringify(exam));
    else window.sessionStorage.removeItem(key);
  } catch {
    // armazenamento indisponível: o simulado segue apenas em memória
  }
}

/** Soma ao item atual o tempo em que ele ficou na tela. */
function stopClock(exam: Exam): Exam {
  const now = Math.min(Date.now(), exam.endsAt);
  const spent = Math.max(0, Math.round((now - exam.shownAt) / 1000));
  return {
    ...exam,
    shownAt: now,
    entries: exam.entries.map((entry, i) =>
      i === exam.current
        ? { ...entry, seconds: Math.min(86400, entry.seconds + spent) }
        : entry,
    ),
  };
}

export function SimuladoPage({ userId }: { userId: string }) {
  // v2: rascunhos antigos (antes da escolha de língua) são descartados —
  // uma prova montada sem língua escolhida pode misturar Inglês e Espanhol.
  const draftKey = `prf-tatico:simulado:v2:${userId}`;
  const legacyDraftKey = `prf-tatico:simulado:${userId}`;
  const [exam, setExam] = useState<Exam | null>(null);

  useEffect(() => {
    saveDraft(legacyDraftKey, null);
    const draft = loadDraft(draftKey);
    const answered =
      draft?.entries.filter((e) => e.selected !== null).length ?? 0;
    if (
      draft?.finished &&
      classifySimuladoFinish(answered, draft.entries.length) === "vazio"
    ) {
      saveDraft(draftKey, null);
      setExam(null);
    } else {
      setExam(draft);
    }
  }, [draftKey, legacyDraftKey]);

  const update = useCallback(
    (next: Exam | null) => {
      saveDraft(draftKey, next);
      setExam(next);
    },
    [draftKey],
  );

  return (
    <div className="space-y-5">
      <header>
        <p className="font-tabular text-[13px] font-semibold tracking-wide text-primary">
          TREINO DE PROVA · CERTO OU ERRADO
        </p>
        <h1 className="mt-2 text-3xl font-bold">Simulado</h1>
        <p className="mt-2 max-w-prose text-base leading-relaxed text-muted-foreground">
          Nota líquida: acerto vale +1, erro vale −1 e item em branco vale 0. Só
          entra na sua evolução o que você responder e confirmar ao finalizar —
          abrir para conferir ou sair sem registrar não gera nota nem registro.
        </p>
      </header>
      {!exam ? (
        <Setup userId={userId} onStart={update} />
      ) : exam.finished ? (
        <Result exam={exam} onClose={() => update(null)} />
      ) : (
        <Running exam={exam} userId={userId} onChange={update} />
      )}
    </div>
  );
}

function Setup({
  userId,
  onStart,
}: {
  userId: string;
  onStart: (exam: Exam) => void;
}) {
  const [mode, setMode] = useState<"prova-completa" | "treino-focado">(
    "prova-completa",
  );
  return (
    <div className="space-y-4">
      <div
        className="grid gap-3 sm:grid-cols-2"
        role="tablist"
        aria-label="Modo do simulado"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "prova-completa"}
          onClick={() => setMode("prova-completa")}
          className={cn(
            "rounded-lg border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
            mode === "prova-completa"
              ? "border-primary bg-primary/10"
              : "border-border bg-card hover:border-primary/50",
          )}
        >
          <span className="text-lg font-bold">
            Prova completa — {PRF_EXAM_TOTAL_ITEMS} itens
          </span>
          <span className="mt-1 block text-sm text-muted-foreground">
            A prova inteira, na distribuição do edital: Bloco I, Trânsito no
            Bloco II e Direito no Bloco III, com nota líquida CEBRASPE.
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "treino-focado"}
          onClick={() => setMode("treino-focado")}
          className={cn(
            "rounded-lg border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
            mode === "treino-focado"
              ? "border-primary bg-primary/10"
              : "border-border bg-card hover:border-primary/50",
          )}
        >
          <span className="text-lg font-bold">Treino focado</span>
          <span className="mt-1 block text-sm text-muted-foreground">
            Poucos itens de uma disciplina para fortalecer um tema por vez.
          </span>
        </button>
      </div>
      {mode === "prova-completa" ? (
        <FullExamSetup userId={userId} onStart={onStart} />
      ) : (
        <FocusedSetup onStart={onStart} />
      )}
    </div>
  );
}

function FullExamSetup({
  userId,
  onStart,
}: {
  userId: string;
  onStart: (exam: Exam) => void;
}) {
  const [minutes, setMinutes] = useState("240");
  // Como na inscrição real: a língua é escolhida antes de começar.
  // A preferência fica neste aparelho (sem schema novo) para a próxima prova.
  const languageKey = `prf-tatico:lingua-estrangeira:${userId}`;
  const [language, setLanguage] = useState<ForeignLanguage | null>(null);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(languageKey);
      if (saved === "ingles" || saved === "espanhol") setLanguage(saved);
    } catch {
      // sem armazenamento: o aluno escolhe a cada prova
    }
  }, [languageKey]);
  function chooseLanguage(next: ForeignLanguage) {
    setLanguage(next);
    try {
      window.localStorage.setItem(languageKey, next);
    } catch {
      // preferência não persistiu; a escolha vale para esta prova
    }
  }
  const queries = useQueries({
    queries: PRF_EXAM_BLUEPRINT.map((entry) =>
      questionCatalogPageQueryOptions({
        page: 0,
        // Língua Estrangeira busca as duas línguas para filtrar a escolhida.
        pageSize:
          entry.subject === "Língua Estrangeira"
            ? 50
            : Math.min(50, entry.items * 2),
        questionType: "certo_errado",
        subject: entry.subject,
      }),
    ),
  });
  const pending = queries.some((q) => q.isPending);
  const failed = queries.some((q) => q.isError);
  const available = queries.flatMap((q) => q.data?.items ?? []);
  const { slots, coverage, missingSubjects } = buildFullExam(
    available,
    () => 0.5,
    language ?? "ingles",
  );
  const total = slots.length;

  function start() {
    const now = Date.now();
    if (!language) return;
    const built = buildFullExam(available, Math.random, language);
    onStart({
      entries: built.slots.map((slot) => ({
        question: slot.question,
        label: slot.subject,
        attemptId: crypto.randomUUID(),
        selected: null,
        seconds: 0,
      })),
      current: 0,
      shownAt: now,
      endsAt: now + Number(minutes) * 60_000,
      finished: false,
      mode: "prova-completa",
      coverage: built.coverage,
      foreignLanguage: language,
      viewMode: "caderno-aberto",
    });
  }

  if (failed)
    return (
      <EmptyStudy
        title="Não foi possível carregar as questões"
        detail="Verifique sua conexão e tente novamente."
      >
        <Button onClick={() => queries.forEach((q) => void q.refetch())}>
          Tentar novamente
        </Button>
      </EmptyStudy>
    );

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <fieldset className="space-y-3 rounded-xl border-2 border-primary/50 bg-primary/5 p-4">
        <legend className="px-1 text-base font-bold">
          Língua estrangeira — escolha antes de começar, como na inscrição
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(FOREIGN_LANGUAGE_LABELS) as ForeignLanguage[]).map(
            (option) => (
              <button
                key={option}
                type="button"
                aria-pressed={language === option}
                onClick={() => chooseLanguage(option)}
                className={cn(
                  "rounded-lg border-2 p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  language === option
                    ? "border-primary bg-primary/10"
                    : "border-border bg-background hover:border-primary/50",
                )}
              >
                <span className="text-lg font-bold">
                  {FOREIGN_LANGUAGE_LABELS[option]}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  8 itens do Bloco I só em{" "}
                  {FOREIGN_LANGUAGE_LABELS[option].toLowerCase()}
                  {language === option ? " · escolhido" : ""}
                </span>
              </button>
            ),
          )}
        </div>
        {!language && (
          <p className="text-xs text-muted-foreground">
            Escolha Inglês ou Espanhol para montar a prova — a outra língua não
            entra.
          </p>
        )}
      </fieldset>
      <div className="space-y-1 text-sm text-muted-foreground">
        <div className="flex items-center gap-3">
          <img
            src={medalhaoLobo}
            alt=""
            className="h-8 w-8 object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
          />
          <BrandMark />
        </div>
        <p className="font-semibold text-foreground">
          Como funciona a prova completa
        </p>
        <p>
          Caderno com capa e instruções, blocos e disciplinas na ordem do
          edital, itens numerados em sequência e folha de respostas separada —
          estrutura inspirada na experiência de prova, com questões inéditas
          verificadas da plataforma (IA verificada), nunca prova oficial.
        </p>
        <p>
          Marque Certo ou Errado em cada item. Acerto +1, erro −1, em branco 0.
          Você pode imprimir o caderno e a folha de respostas em PDF durante a
          prova; ao finalizar, o gabarito comentado também imprime.
        </p>
      </div>
      <div className="grid gap-3 sm:max-w-xs">
        <StudySelect
          label="Tempo de prova"
          value={minutes}
          onChange={setMinutes}
          options={[
            { value: "180", label: "3 horas" },
            { value: "240", label: "4 horas (padrão)" },
            { value: "270", label: "4 horas e 30 minutos" },
          ]}
        />
      </div>
      <p className="text-sm text-muted-foreground" role="status">
        {pending
          ? "Montando a prova com o acervo atual…"
          : !language
            ? "A cobertura da prova aparece depois da escolha da língua estrangeira."
            : total === PRF_EXAM_TOTAL_ITEMS
              ? `Prova completa com ${total} itens, na distribuição do edital, com Língua Estrangeira em ${FOREIGN_LANGUAGE_LABELS[language]}.`
              : `Com o acervo atual, esta prova terá ${total} de ${PRF_EXAM_TOTAL_ITEMS} itens, com Língua Estrangeira em ${FOREIGN_LANGUAGE_LABELS[language]}. Disciplinas em construção no banco: ${missingSubjects.join(", ")}. Conforme novas questões forem publicadas, a prova se completa sozinha — sem repetir questão e sem misturar a outra língua.`}
      </p>
      {!pending && language && (
        <ul className="grid gap-x-10 gap-y-1.5 text-[15px] text-muted-foreground md:grid-cols-2">
          {coverage.map((c) => (
            <li
              key={c.subject}
              className="flex items-baseline justify-between gap-4 border-b border-border/60 pb-1.5"
            >
              <span>
                Bloco {c.block} · {c.subject}
              </span>
              <span className="font-tabular shrink-0 font-semibold text-foreground">
                {c.included}/{c.target}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Button onClick={start} disabled={pending || !total || !language}>
        <Play />
        Iniciar prova completa
      </Button>
    </section>
  );
}

function FocusedSetup({ onStart }: { onStart: (exam: Exam) => void }) {
  const [subject, setSubject] = useState("all");
  const [size, setSize] = useState("20");
  const [minutes, setMinutes] = useState("30");
  const catalog = useQuery(
    questionCatalogPageQueryOptions({
      page: 0,
      pageSize: 50,
      questionType: "certo_errado",
      subject: subject === "all" ? undefined : subject,
    }),
  );
  const available = catalog.data?.items ?? [];
  const count = Math.min(Number(size), available.length);

  function start() {
    const now = Date.now();
    onStart({
      entries: shuffle(available)
        .slice(0, count)
        .map((question) => ({
          question,
          attemptId: crypto.randomUUID(),
          selected: null,
          seconds: 0,
        })),
      current: 0,
      shownAt: now,
      endsAt: now + Number(minutes) * 60_000,
      finished: false,
      mode: "treino-focado",
    });
  }

  if (catalog.isError)
    return (
      <EmptyStudy
        title="Não foi possível carregar as questões"
        detail="Verifique sua conexão e tente novamente."
      >
        <Button onClick={() => void catalog.refetch()}>Tentar novamente</Button>
      </EmptyStudy>
    );

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <StudySelect
          label="Disciplina"
          value={subject}
          onChange={setSubject}
          options={[
            { value: "all", label: "Todas" },
            ...(catalog.data?.facets.subjects ?? []).map((v) => ({
              value: v,
              label: v,
            })),
          ]}
        />
        <StudySelect
          label="Quantidade máxima de itens"
          value={size}
          onChange={setSize}
          options={["10", "20", "30", "50"].map((v) => ({
            value: v,
            label: v,
          }))}
        />
        <StudySelect
          label="Tempo"
          value={minutes}
          onChange={setMinutes}
          options={["15", "30", "60", "120"].map((v) => ({
            value: v,
            label: `${v} minutos`,
          }))}
        />
      </div>
      <p className="text-sm text-muted-foreground" role="status">
        {catalog.isPending
          ? "Carregando questões…"
          : count
            ? `Este simulado terá ${count} ${count === 1 ? "item" : "itens"}.`
            : "Ainda não há questões Certo/Errado para esta disciplina."}
      </p>
      {!catalog.isPending && !count && (
        <Link
          to="/questoes"
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Ver as Questões
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
      <Button onClick={start} disabled={!count}>
        <Play />
        Iniciar simulado
      </Button>
    </section>
  );
}

function Running({
  exam,
  userId,
  onChange,
}: {
  exam: Exam;
  userId: string;
  onChange: (exam: Exam | null) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [pendingLanguage, setPendingLanguage] =
    useState<ForeignLanguage | null>(null);
  // Acervo de língua para trocar no meio da prova sem remontar o resto.
  const foreignCatalog = useQuery({
    ...questionCatalogPageQueryOptions({
      page: 0,
      pageSize: 50,
      questionType: "certo_errado",
      subject: "Língua Estrangeira",
    }),
    enabled: exam.mode === "prova-completa",
  });
  // Prova completa sempre abre no caderno vertical; item a item é alternativa.
  const [viewMode, setViewMode] = useState<"caderno-aberto" | "item-a-item">(
    exam.mode === "prova-completa"
      ? "caderno-aberto"
      : (exam.viewMode ?? "item-a-item"),
  );
  const entry = exam.entries[exam.current]!;
  const answered = exam.entries.filter((e) => e.selected !== null).length;
  const remaining = Math.ceil((exam.endsAt - now) / 1000);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  const finishKind = classifySimuladoFinish(answered, exam.entries.length);

  // Tempo esgotado sem nenhuma resposta = só conferiu: descarta sem registrar.
  // Com respostas, o fim do tempo finaliza como prova real.
  useEffect(() => {
    if (now < exam.endsAt) return;
    if (finishKind === "vazio") {
      toast.info(
        "Simulado encerrado sem respostas. Nada foi registrado na sua evolução.",
      );
      onChange(null);
    } else {
      onChange({ ...stopClock(exam), finished: true });
    }
  }, [now, exam, onChange, finishKind]);

  function discard() {
    toast.info("Simulado descartado. Nada foi registrado na sua evolução.");
    onChange(null);
  }

  function requestFinish() {
    // Finalizar sem responder nunca gera nota zero: é descarte, não desempenho.
    if (finishKind === "vazio") discard();
    else setConfirming(true);
  }

  function goTo(index: number) {
    onChange({ ...stopClock(exam), current: index });
  }

  function select(value: number) {
    selectAt(exam.current, value);
  }

  function selectAt(index: number, value: number) {
    onChange({
      ...exam,
      current: index,
      entries: exam.entries.map((e, i) =>
        i === index
          ? { ...e, selected: e.selected === value ? null : value }
          : e,
      ),
    });
  }

  function swapLanguage(next: ForeignLanguage) {
    const entries = swapForeignLanguage(
      exam.entries,
      foreignCatalog.data?.items ?? [],
      next,
      (question, label) => ({
        question,
        label,
        attemptId: crypto.randomUUID(),
        selected: null,
        seconds: 0,
      }),
    );
    setPendingLanguage(null);
    if (!entries) {
      toast.info(
        `Ainda não há itens suficientes de ${FOREIGN_LANGUAGE_LABELS[next]} no acervo para trocar agora. Sua prova segue como está.`,
      );
      return;
    }
    try {
      window.localStorage.setItem(
        `prf-tatico:lingua-estrangeira:${userId}`,
        next,
      );
    } catch {
      // preferência não persistiu; a troca vale para esta prova
    }
    onChange({
      ...exam,
      entries,
      foreignLanguage: next,
      ...(exam.coverage
        ? {
            coverage: exam.coverage.map((c) =>
              c.subject.startsWith("Língua Estrangeira")
                ? {
                    ...c,
                    subject: `Língua Estrangeira — ${FOREIGN_LANGUAGE_LABELS[next]}`,
                  }
                : c,
            ),
          }
        : {}),
    });
    toast.success(
      `Língua estrangeira trocada para ${FOREIGN_LANGUAGE_LABELS[next]}. Só os itens de língua foram remontados — o resto da prova e o tempo ficaram.`,
    );
  }

  function changeViewMode(next: "caderno-aberto" | "item-a-item") {
    setViewMode(next);
    onChange({ ...exam, viewMode: next });
  }

  function scrollToItem(index: number) {
    document
      .getElementById(`simulado-item-${index + 1}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const blockStarts = (["I", "II", "III"] as const)
    .map((block) => ({
      block,
      index: exam.entries.findIndex(
        (e) => blockOfSubject(e.question.subject) === block,
      ),
    }))
    .filter((b) => b.index >= 0);

  return (
    <section className="mx-auto w-full max-w-[1080px] space-y-4">
      <PrintBooklet exam={exam} />
      <div className="screen-only space-y-4">
        <div className="sticky top-2 z-20 space-y-2 rounded-xl border border-border bg-card/95 px-3 py-2 shadow-sm backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-tabular inline-flex items-center gap-2 text-lg font-semibold">
              <Clock className="h-5 w-5 text-primary" />
              {formatClock(remaining)}
            </span>
            <span className="text-sm text-muted-foreground">
              {answered} de {exam.entries.length} respondidos
            </span>
            <div
              className="flex items-center gap-1"
              role="group"
              aria-label="Modo de visualização"
            >
              <Button
                size="sm"
                variant={viewMode === "caderno-aberto" ? "default" : "outline"}
                aria-pressed={viewMode === "caderno-aberto"}
                onClick={() => changeViewMode("caderno-aberto")}
              >
                Caderno vertical
              </Button>
              <Button
                size="sm"
                variant={viewMode === "item-a-item" ? "default" : "outline"}
                aria-pressed={viewMode === "item-a-item"}
                onClick={() => changeViewMode("item-a-item")}
              >
                Item a item
              </Button>
            </div>
          </div>
          {exam.mode === "prova-completa" && (
            <div className="flex flex-wrap items-center gap-2">
              {blockStarts.map(({ block, index }) => (
                <Button
                  key={block}
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    viewMode === "caderno-aberto"
                      ? scrollToItem(index)
                      : goTo(index)
                  }
                >
                  Bloco {block} · item {index + 1}
                </Button>
              ))}
              <PrintButton label="Imprimir caderno e folha de respostas (PDF)" />
            </div>
          )}
          {exam.mode === "prova-completa" && exam.foreignLanguage && (
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Língua estrangeira da prova"
            >
              <span className="text-sm text-muted-foreground">
                Língua Estrangeira:{" "}
                <strong className="text-foreground">
                  {FOREIGN_LANGUAGE_LABELS[exam.foreignLanguage]}
                </strong>
              </span>
              {(Object.keys(FOREIGN_LANGUAGE_LABELS) as ForeignLanguage[]).map(
                (option) => (
                  <Button
                    key={option}
                    size="sm"
                    variant={
                      exam.foreignLanguage === option ? "default" : "outline"
                    }
                    aria-pressed={exam.foreignLanguage === option}
                    onClick={() =>
                      option !== exam.foreignLanguage &&
                      setPendingLanguage(option)
                    }
                  >
                    {FOREIGN_LANGUAGE_LABELS[option]}
                  </Button>
                ),
              )}
              {pendingLanguage && (
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  Trocar para {FOREIGN_LANGUAGE_LABELS[pendingLanguage]}{" "}
                  remonta só os itens de língua — respostas dos demais itens
                  e o tempo ficam; respostas de língua são apagadas.
                  <Button size="sm" onClick={() => swapLanguage(pendingLanguage)}>
                    Trocar língua
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPendingLanguage(null)}
                  >
                    Cancelar
                  </Button>
                </span>
              )}
            </div>
          )}
        </div>

        <details className="rounded-xl border border-border bg-card p-3 lg:hidden">
          <summary className="cursor-pointer text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            Folha de respostas · {answered} de {exam.entries.length} marcados
          </summary>
          <AnswerSheetGrid
            exam={exam}
            onJump={(i) =>
              viewMode === "caderno-aberto" ? scrollToItem(i) : goTo(i)
            }
          />
        </details>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,760px)_220px] lg:justify-center">
          <div className="min-w-0">
            {viewMode === "caderno-aberto" ? (
              <OpenBooklet exam={exam} onSelect={selectAt} />
            ) : (
              <>
                <div className="mx-auto w-full max-w-[760px] rounded-xl border border-border bg-card px-5 py-6 sm:px-8">
                  <p className="text-xs text-primary">
                    Item {exam.current + 1} ·{" "}
                    {entry.label ?? entry.question.subject}
                  </p>
                  <p className="mt-3 whitespace-pre-wrap break-words text-lg leading-relaxed">
                    {entry.question.prompt}
                  </p>
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {entry.question.options.map((option, i) => (
                      <Button
                        key={option}
                        variant={entry.selected === i ? "default" : "secondary"}
                        aria-pressed={entry.selected === i}
                        className="h-12"
                        onClick={() => select(i)}
                      >
                        {option}
                      </Button>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Toque de novo na resposta marcada para deixar em branco.
                  </p>
                </div>
              </>
            )}
          </div>
          <aside
            className="sticky top-32 hidden max-h-[calc(100vh-10rem)] overflow-y-auto rounded-xl border border-border bg-card p-3 lg:block"
            aria-label="Folha de respostas"
          >
            <p className="text-sm font-semibold">Folha de respostas</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {answered} de {exam.entries.length} marcados
            </p>
            <AnswerSheetGrid
              exam={exam}
              onJump={(i) =>
                viewMode === "caderno-aberto" ? scrollToItem(i) : goTo(i)
              }
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Toque num número para ir direto ao item.
            </p>
          </aside>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {viewMode === "item-a-item" && (
              <>
                <Button
                  variant="ghost"
                  disabled={exam.current === 0}
                  onClick={() => goTo(exam.current - 1)}
                >
                  <ChevronLeft />
                  Anterior
                </Button>
                <Button
                  variant="ghost"
                  disabled={exam.current === exam.entries.length - 1}
                  onClick={() => goTo(exam.current + 1)}
                >
                  Próximo
                  <ChevronRight />
                </Button>
              </>
            )}
          </div>
          {leaving ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm">
                Sair agora descarta o simulado sem registrar nada. Confirmar?
              </span>
              <Button variant="ghost" onClick={() => setLeaving(false)}>
                Continuar prova
              </Button>
              <Button variant="destructive" onClick={discard}>
                Sair sem registrar
              </Button>
            </div>
          ) : confirming ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm">
                {finishKind === "parcial"
                  ? `Simulado incompleto: ${answered} de ${exam.entries.length} respondidos. Registrar só conta as respostas marcadas na evolução; descartar não registra nada.`
                  : "Todos os itens respondidos. Finalizar e corrigir?"}
              </span>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Voltar
              </Button>
              {finishKind === "parcial" && (
                <Button variant="outline" onClick={discard}>
                  Descartar sem registrar
                </Button>
              )}
              <Button
                onClick={() => onChange({ ...stopClock(exam), finished: true })}
              >
                {finishKind === "parcial"
                  ? "Finalizar e registrar respondidas"
                  : "Sim, finalizar"}
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="ghost"
                onClick={() => (answered ? setLeaving(true) : discard())}
              >
                Sair sem registrar
              </Button>
              <Button onClick={requestFinish}>
                <Flag />
                Finalizar simulado
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Folha de respostas em grade compacta vertical: painel lateral no
 * desktop, recolhível no celular — nunca ocupando a largura da tela.
 */
function AnswerSheetGrid({
  exam,
  onJump,
}: {
  exam: Exam;
  onJump: (index: number) => void;
}) {
  return (
    <nav
      className="mt-3 grid grid-cols-5 gap-1"
      aria-label="Itens da folha de respostas"
    >
      {exam.entries.map((e, i) => (
        <Button
          key={e.question.id}
          size="sm"
          variant={e.selected !== null ? "secondary" : "ghost"}
          className={cn(
            "font-tabular h-8 w-full px-0 text-xs",
            i === exam.current && "border border-primary",
          )}
          aria-current={i === exam.current ? "step" : undefined}
          aria-label={`Ir para o item ${i + 1}, ${e.selected !== null ? "respondido" : "em branco"}`}
          onClick={() => onJump(i)}
        >
          {i + 1}
        </Button>
      ))}
    </nav>
  );
}

/**
 * Caderno aberto na tela: a prova inteira em sequência contínua, como o
 * caderno impresso aberto — blocos e disciplinas na ordem, numeração
 * contínua, marcação Certo/Errado em cada item sem sair da página e
 * folha de respostas em painel lateral vertical. Identidade discreta, foco no item.
 */
function OpenBooklet({
  exam,
  onSelect,
}: {
  exam: Exam;
  onSelect: (index: number, value: number) => void;
}) {
  const groups: {
    block: string;
    subject: string;
    items: { entry: Entry; index: number }[];
  }[] = [];
  exam.entries.forEach((entry, index) => {
    const block = blockOfSubject(entry.question.subject) ?? "—";
    const subject = entry.label ?? entry.question.subject;
    const last = groups[groups.length - 1];
    if (last && last.block === block && last.subject === subject)
      last.items.push({ entry, index });
    else groups.push({ block, subject, items: [{ entry, index }] });
  });
  return (
    <div className="mx-auto w-full max-w-[760px]">
      <div className="rounded-xl border border-border bg-card px-5 py-6 shadow-sm sm:px-10 sm:py-8">
        <header className="border-b border-border pb-4 text-center">
          <img
            src={medalhaoLobo}
            alt=""
            className="mx-auto h-10 w-10 object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.35)]"
          />
          <p className="mt-2 text-xs tracking-[0.18em] text-muted-foreground">
            PRF TÁTICO · CADERNO DE PROVA
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {exam.entries.length} itens · acerto +1, erro −1, em branco 0
            {exam.foreignLanguage
              ? ` · Língua Estrangeira: ${FOREIGN_LANGUAGE_LABELS[exam.foreignLanguage]}`
              : ""}
          </p>
        </header>
        {groups.map((group) => (
          <section
            key={`${group.block}-${group.subject}-${group.items[0]!.index}`}
            aria-label={`Bloco ${group.block}, ${group.subject}`}
            className="mt-6"
          >
            <h2 className="border-b border-border pb-2 text-sm font-bold tracking-wide">
              Bloco {group.block} — {group.subject}
            </h2>
            <div className="divide-y divide-border">
              {group.items.map(({ entry, index }) => (
                <article
                  key={entry.question.id}
                  id={`simulado-item-${index + 1}`}
                  className="scroll-mt-24 py-5"
                >
                  <p className="whitespace-pre-wrap break-words leading-relaxed">
                    <strong className="font-tabular">{index + 1}.</strong>{" "}
                    {entry.question.prompt}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {entry.question.options.map((option, i) => (
                      <Button
                        key={option}
                        size="sm"
                        variant={entry.selected === i ? "default" : "outline"}
                        aria-pressed={entry.selected === i}
                        aria-label={`Item ${index + 1}: marcar ${option}`}
                        onClick={() => onSelect(index, i)}
                      >
                        {option}
                      </Button>
                    ))}
                    <span className="self-center text-xs text-muted-foreground">
                      {entry.selected === null
                        ? "Em branco"
                        : `Marcado: ${entry.question.options[entry.selected]}`}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
        <footer className="mt-8 border-t border-border pt-4 text-center text-xs text-muted-foreground">
          Fim do caderno · Confira a folha de respostas antes de finalizar.
        </footer>
      </div>
    </div>
  );
}

function Result({ exam, onClose }: { exam: Exam; onClose: () => void }) {
  const run = useServerFn(submitAnswer);
  const reveal = useServerFn(revealQuestionAnswer);
  const client = useQueryClient();
  const [corrections, setCorrections] = useState<Record<
    string,
    Correction
  > | null>(null);
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  // Os attemptId são fixos por item, então repetir o envio não duplica tentativas.
  const correct = useCallback(async () => {
    setFailed(false);
    try {
      const next: Record<string, Correction> = {};
      for (const entry of exam.entries) {
        if (entry.selected === null) continue;
        const response = await run({
          data: {
            question_id: entry.question.id,
            selected_index: entry.selected,
            duration_seconds: entry.seconds,
            confidence: null,
            attempt_id: entry.attemptId,
          },
        });
        const { is_correct } = z
          .object({ is_correct: z.boolean() })
          .parse(response);
        const key = await reveal({
          data: { question_id: entry.question.id, attempt_id: entry.attemptId },
        });
        next[entry.question.id] = {
          isCorrect: is_correct,
          correctIndex: key.correct_index,
          explanation: key.explanation,
        };
      }
      setCorrections(next);
      void client.invalidateQueries({ queryKey: ["pedagogy-metrics"] });
      void client.invalidateQueries({ queryKey: ["pedagogy"] });
      void client.invalidateQueries({ queryKey: ["study-sessions"] });
    } catch (error) {
      setFailed(true);
      toast.error(
        error instanceof Error ? error.message : "Não foi possível corrigir.",
      );
    }
  }, [exam, run, reveal, client]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void correct();
  }, [correct]);

  if (failed)
    return (
      <EmptyStudy
        title="A correção não terminou"
        detail="Suas marcações continuam guardadas nesta aba. Tente novamente."
      >
        <div className="flex gap-2">
          <Button onClick={() => void correct()}>Tentar novamente</Button>
          <Button variant="ghost" onClick={onClose}>
            Descartar
          </Button>
        </div>
      </EmptyStudy>
    );

  if (!corrections)
    return (
      <p
        className="py-10 text-center text-sm text-muted-foreground"
        role="status"
      >
        Corrigindo o simulado…
      </p>
    );

  const { overall, bySubject } = scoreSimulado(
    exam.entries.map((e) => ({
      subject: e.question.subject,
      isCorrect: corrections[e.question.id]?.isCorrect ?? null,
    })),
  );

  return (
    <section className="space-y-6" aria-live="polite">
      <PrintBooklet exam={exam} corrections={corrections} />
      <div className="no-print flex flex-wrap items-center gap-3">
        <img
          src={medalhaoLobo}
          alt=""
          className="h-8 w-8 object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
        />
        <PrintButton label="Imprimir gabarito comentado (PDF)" />
        <p className="text-sm text-muted-foreground">
          Prova concluída. Cada erro revisado vira acerto na próxima — a matilha
          segue contigo.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {(
          [
            ["Nota líquida", overall.net],
            ["Acertos", overall.correct],
            ["Erros", overall.wrong],
            ["Em branco", overall.blank],
          ] as const
        ).map(([label, value]) =>
          label === "Erros" && overall.wrong > 0 ? (
            <Link
              key={label}
              to="/erros"
              aria-label={`Ver seus ${overall.wrong} erros no Caderno de Erros`}
              className="group border-l-2 border-primary/30 pl-4 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="font-tabular text-2xl font-semibold">{value}</div>
              <p className="mt-1 flex items-center gap-0.5 text-xs text-muted-foreground group-hover:text-primary">
                {label}
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </p>
            </Link>
          ) : (
            <div key={label} className="border-l-2 border-primary/30 pl-4">
              <div className="font-tabular text-2xl font-semibold">{value}</div>
              <p className="mt-1 text-xs text-muted-foreground">{label}</p>
            </div>
          ),
        )}
      </div>

      {exam.mode === "prova-completa" && (
        <div>
          <h2 className="text-lg font-semibold">Por bloco do edital</h2>
          <div className="mt-2 divide-y divide-border">
            {scoreByBlock(
              exam.entries.map((e) => ({
                subject: e.question.subject,
                isCorrect: corrections[e.question.id]?.isCorrect ?? null,
              })),
            ).map((b) => (
              <div
                key={b.block}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <span className="font-medium">Bloco {b.block}</span>
                <span className="font-tabular text-muted-foreground">
                  {b.correct} C · {b.wrong} E · {b.blank} em branco · líquida{" "}
                  {b.net} de {b.total} itens
                </span>
              </div>
            ))}
          </div>
          {exam.coverage &&
            exam.coverage.some((c) => c.included < c.target) && (
              <p className="mt-2 text-xs text-muted-foreground">
                Prova montada com o acervo atual:{" "}
                {exam.coverage
                  .filter((c) => c.included < c.target)
                  .map((c) => `${c.subject} ${c.included}/${c.target}`)
                  .join(" · ")}
                . Conforme novas questões forem publicadas, a prova se completa
                sozinha.
              </p>
            )}
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold">Por disciplina</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Toque numa disciplina para continuar praticando nela — cada clique
          vira treino.
        </p>
        <div className="mt-2 divide-y divide-border">
          {bySubject.map((s) => (
            <Link
              key={s.subject}
              to="/questoes"
              search={{ disciplina: s.subject }}
              aria-label={`Praticar questões de ${s.subject} nas Questões`}
              className="group -mx-2 flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-3 text-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="font-medium">{s.subject}</span>
              <span className="flex items-center gap-1 font-tabular text-muted-foreground">
                {s.correct} C · {s.wrong} E · {s.blank} em branco · líquida{" "}
                {s.net}
                <ChevronRight className="h-4 w-4 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
              </span>
            </Link>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Correção item a item</h2>
        {exam.entries.map((e, i) => {
          const c = corrections[e.question.id];
          return (
            <div
              key={e.question.id}
              className="rounded-lg border border-border bg-card p-4"
            >
              <p
                className={cn(
                  "text-xs font-semibold",
                  !c
                    ? "text-muted-foreground"
                    : c.isCorrect
                      ? "text-success"
                      : "text-destructive",
                )}
              >
                Item {i + 1} ·{" "}
                {!c ? "Em branco" : c.isCorrect ? "Acerto" : "Erro"}
              </p>
              <p className="mt-2 break-words text-sm">{e.question.prompt}</p>
              {c ? (
                <p className="mt-2 break-words text-sm text-muted-foreground">
                  <strong>
                    Gabarito: {e.question.options[c.correctIndex]}.
                  </strong>{" "}
                  {c.explanation}
                </p>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  O gabarito só é liberado para itens respondidos.
                </p>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                Fonte: {e.question.source}
              </p>
              <Link
                to="/questoes"
                search={{ disciplina: e.question.subject }}
                aria-label={`Praticar mais questões de ${e.question.subject}`}
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Praticar {e.question.subject}
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          );
        })}
      </div>

      <Button onClick={onClose}>
        <Play />
        Novo simulado
      </Button>
    </section>
  );
}

/**
 * Caderno de prova imprimível: capa/instruções, itens por bloco e disciplina
 * na ordem do edital, folha de respostas separada e, com corrections,
 * gabarito comentado. Estrutura inspirada na experiência de prova, sem
 * logotipo/brasão oficial e sem texto de prova oficial: as questões são as
 * inéditas verificadas da plataforma.
 */
function PrintBooklet({
  exam,
  corrections,
}: {
  exam: Exam;
  corrections?: Record<string, Correction>;
}) {
  const groups: {
    block: string;
    subject: string;
    items: { entry: Entry; number: number }[];
  }[] = [];
  exam.entries.forEach((entry, i) => {
    const block = blockOfSubject(entry.question.subject) ?? "—";
    const subject = entry.label ?? entry.question.subject;
    const last = groups[groups.length - 1];
    if (last && last.block === block && last.subject === subject)
      last.items.push({ entry, number: i + 1 });
    else groups.push({ block, subject, items: [{ entry, number: i + 1 }] });
  });
  return (
    <div className="print-only" aria-hidden="true">
      <header>
        <img src={medalhaoLobo} alt="" width={64} height={64} />
        <BrandMark />
        <p>PRF TÁTICO — PLATAFORMA DE PREPARAÇÃO</p>
        <h1>
          {exam.mode === "prova-completa" ? "Prova completa" : "Simulado"} —
          Certo ou Errado
        </h1>
        <p>
          {exam.entries.length} itens
          {exam.foreignLanguage
            ? ` · Língua Estrangeira: ${FOREIGN_LANGUAGE_LABELS[exam.foreignLanguage]}`
            : ""}{" "}
          · Nota líquida: acerto +1, erro −1, em branco 0 · Questões inéditas
          verificadas da plataforma (IA verificada), não é prova oficial.
        </p>
        <p>
          Nome: ________________________________________ Data:
          ____/____/________
        </p>
        <h2>Instruções</h2>
        <ol>
          <li>
            Leia cada item e marque Certo ou Errado na folha de respostas.
          </li>
          <li>
            Item em branco vale 0; erro desconta 1 ponto. Marque com estratégia.
          </li>
          <li>
            Confira a numeração: caderno e folha de respostas seguem a mesma
            ordem.
          </li>
        </ol>
      </header>
      {groups.map((group) => (
        <section
          key={`${group.block}-${group.subject}-${group.items[0]!.number}`}
        >
          <h2>
            Bloco {group.block} — {group.subject}
          </h2>
          {group.items.map(({ entry, number }) => (
            <article key={entry.question.id}>
              <p>
                <strong>{number}.</strong> {entry.question.prompt}
              </p>
              <p>( ) Certo&nbsp;&nbsp;&nbsp;( ) Errado</p>
              {corrections?.[entry.question.id] && (
                <p>
                  <strong>
                    Gabarito:{" "}
                    {
                      entry.question.options[
                        corrections[entry.question.id]!.correctIndex
                      ]
                    }
                    .
                  </strong>{" "}
                  {corrections[entry.question.id]!.explanation}
                </p>
              )}
            </article>
          ))}
        </section>
      ))}
      <section className="print-page-break">
        <img src={medalhaoLobo} alt="" width={40} height={40} />
        <BrandMark />
        <h2>Folha de respostas</h2>
        <p>
          Nome: ________________________________________ Data:
          ____/____/________
        </p>
        <table>
          <tbody>
            {exam.entries.map((entry, i) => (
              <tr key={entry.question.id}>
                <td>{i + 1}</td>
                <td>Certo ( )</td>
                <td>Errado ( )</td>
                <td>{entry.question.subject}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <img src={medalhaoLobo} alt="" width={28} height={28} /> PRF TÁTICO —
          Estude com método. Avance com precisão.
        </p>
      </section>
    </div>
  );
}
