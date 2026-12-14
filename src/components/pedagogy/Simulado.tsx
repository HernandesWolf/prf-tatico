import { useCallback, useEffect, useRef, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Clock, Flag, Play } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/BrandMark";
import medalhaoLobo from "@/assets/medalhao-lobo.svg";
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
  type FullExamCoverage,
} from "@/lib/simulado";
import { cn } from "@/lib/utils";
import { EmptyStudy, StudySelect } from "./StudyShared";

type Entry = {
  question: PracticeQuestionCatalogItem;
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
};

type Correction = { isCorrect: boolean; correctIndex: number; explanation: string };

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
      i === exam.current ? { ...entry, seconds: Math.min(86400, entry.seconds + spent) } : entry,
    ),
  };
}

export function SimuladoPage({ userId }: { userId: string }) {
  const draftKey = `prf-tatico:simulado:${userId}`;
  const [exam, setExam] = useState<Exam | null>(null);

  useEffect(() => {
    const draft = loadDraft(draftKey);
    const answered = draft?.entries.filter((e) => e.selected !== null).length ?? 0;
    if (draft?.finished && classifySimuladoFinish(answered, draft.entries.length) === "vazio") {
      saveDraft(draftKey, null);
      setExam(null);
    } else {
      setExam(draft);
    }
  }, [draftKey]);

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
        <p className="font-tabular text-xs text-primary">TREINO DE PROVA · CERTO OU ERRADO</p>
        <h1 className="mt-2 text-3xl font-bold">Simulado</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Nota líquida: acerto vale +1, erro vale −1 e item em branco vale 0. Só entra na sua
          evolução o que você responder e confirmar ao finalizar — abrir para conferir ou sair sem
          registrar não gera nota nem registro.
        </p>
        <div className="mt-3">
          <PrintButton label="Imprimir simulado / PDF" />
        </div>
      </header>
      {!exam ? (
        <Setup onStart={update} />
      ) : exam.finished ? (
        <Result exam={exam} onClose={() => update(null)} />
      ) : (
        <Running exam={exam} onChange={update} />
      )}
    </div>
  );
}

function Setup({ onStart }: { onStart: (exam: Exam) => void }) {
  const [mode, setMode] = useState<"prova-completa" | "treino-focado">("prova-completa");
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2" role="tablist" aria-label="Modo do simulado">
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
          <span className="text-lg font-bold">Prova completa — {PRF_EXAM_TOTAL_ITEMS} itens</span>
          <span className="mt-1 block text-sm text-muted-foreground">
            A prova inteira, na distribuição do edital: Bloco I, Trânsito no Bloco II e Direito no
            Bloco III, com nota líquida CEBRASPE.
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
        <FullExamSetup onStart={onStart} />
      ) : (
        <FocusedSetup onStart={onStart} />
      )}
    </div>
  );
}

function FullExamSetup({ onStart }: { onStart: (exam: Exam) => void }) {
  const [minutes, setMinutes] = useState("240");
  const queries = useQueries({
    queries: PRF_EXAM_BLUEPRINT.map((entry) =>
      questionCatalogPageQueryOptions({
        page: 0,
        pageSize: Math.min(50, entry.items * 2),
        questionType: "certo_errado",
        subject: entry.subject,
      }),
    ),
  });
  const pending = queries.some((q) => q.isPending);
  const failed = queries.some((q) => q.isError);
  const available = queries.flatMap((q) => q.data?.items ?? []);
  const { slots, coverage, missingSubjects } = buildFullExam(available, () => 0.5);
  const total = slots.length;

  function start() {
    const now = Date.now();
    const built = buildFullExam(available);
    onStart({
      entries: built.slots.map((slot) => ({
        question: slot.question,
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
    });
  }

  if (failed)
    return (
      <EmptyStudy
        title="Não foi possível carregar as questões"
        detail="Verifique sua conexão e tente novamente."
      >
        <Button onClick={() => queries.forEach((q) => void q.refetch())}>Tentar novamente</Button>
      </EmptyStudy>
    );

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="space-y-1 text-sm text-muted-foreground">
        <div className="flex items-center gap-3">
          <img src={medalhaoLobo} alt="" className="h-12 w-12 rounded-full object-cover" />
          <BrandMark />
        </div>
        <p className="font-semibold text-foreground">Como funciona a prova completa</p>
        <p>
          Caderno com capa e instruções, blocos e disciplinas na ordem do edital, itens numerados em
          sequência e folha de respostas separada — estrutura inspirada na experiência de prova, com
          questões inéditas verificadas da plataforma (IA verificada), nunca prova oficial.
        </p>
        <p>
          Marque Certo ou Errado em cada item. Acerto +1, erro −1, em branco 0. Você pode imprimir o
          caderno e a folha de respostas em PDF durante a prova; ao finalizar, o gabarito comentado
          também imprime.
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
          : total === PRF_EXAM_TOTAL_ITEMS
            ? `Prova completa com ${total} itens, na distribuição do edital.`
            : `Com o acervo atual, esta prova terá ${total} de ${PRF_EXAM_TOTAL_ITEMS} itens. Disciplinas em construção no banco: ${missingSubjects.join(", ")}. Conforme novas questões forem publicadas, a prova se completa sozinha — sem repetir questão.`}
      </p>
      {!pending && (
        <ul className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
          {coverage.map((c) => (
            <li key={c.subject} className="flex justify-between gap-2">
              <span>
                Bloco {c.block} · {c.subject}
              </span>
              <span className="font-tabular">
                {c.included}/{c.target}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Button onClick={start} disabled={pending || !total}>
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
            ...(catalog.data?.facets.subjects ?? []).map((v) => ({ value: v, label: v })),
          ]}
        />
        <StudySelect
          label="Quantidade máxima de itens"
          value={size}
          onChange={setSize}
          options={["10", "20", "30", "50"].map((v) => ({ value: v, label: v }))}
        />
        <StudySelect
          label="Tempo"
          value={minutes}
          onChange={setMinutes}
          options={["15", "30", "60", "120"].map((v) => ({ value: v, label: `${v} minutos` }))}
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
          Ver o Banco de Questões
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

function Running({ exam, onChange }: { exam: Exam; onChange: (exam: Exam | null) => void }) {
  const [now, setNow] = useState(() => Date.now());
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);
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
      toast.info("Simulado encerrado sem respostas. Nada foi registrado na sua evolução.");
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
    onChange({
      ...exam,
      entries: exam.entries.map((e, i) =>
        i === exam.current ? { ...e, selected: e.selected === value ? null : value } : e,
      ),
    });
  }

  const blockStarts = (["I", "II", "III"] as const)
    .map((block) => ({
      block,
      index: exam.entries.findIndex((e) => blockOfSubject(e.question.subject) === block),
    }))
    .filter((b) => b.index >= 0);

  return (
    <section className="space-y-4">
      <PrintBooklet exam={exam} />
      <div className="screen-only space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-tabular inline-flex items-center gap-2 text-xl font-semibold">
            <Clock className="h-5 w-5 text-primary" />
            {formatClock(remaining)}
          </span>
          <span className="text-sm text-muted-foreground">
            {answered} de {exam.entries.length} respondidos
          </span>
        </div>

        {exam.mode === "prova-completa" && (
          <div className="flex flex-wrap items-center gap-2">
            {blockStarts.map(({ block, index }) => (
              <Button key={block} size="sm" variant="outline" onClick={() => goTo(index)}>
                Bloco {block} · item {index + 1}
              </Button>
            ))}
            <PrintButton label="Imprimir caderno e folha de respostas (PDF)" />
          </div>
        )}

        <nav className="flex flex-wrap gap-1" aria-label="Itens do simulado">
          {exam.entries.map((e, i) => (
            <Button
              key={e.question.id}
              size="sm"
              variant={e.selected !== null ? "secondary" : "ghost"}
              className={cn("font-tabular w-10", i === exam.current && "border border-primary")}
              aria-current={i === exam.current ? "step" : undefined}
              aria-label={`Ir para o item ${i + 1}, ${e.selected !== null ? "respondido" : "em branco"}`}
              onClick={() => goTo(i)}
            >
              {i + 1}
            </Button>
          ))}
        </nav>

        <div className="rounded-lg border border-border bg-card p-5 sm:p-7">
          <p className="text-xs text-primary">
            Item {exam.current + 1} · {entry.question.subject}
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

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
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
              <Button onClick={() => onChange({ ...stopClock(exam), finished: true })}>
                {finishKind === "parcial" ? "Finalizar e registrar respondidas" : "Sim, finalizar"}
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" onClick={() => (answered ? setLeaving(true) : discard())}>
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

function Result({ exam, onClose }: { exam: Exam; onClose: () => void }) {
  const run = useServerFn(submitAnswer);
  const reveal = useServerFn(revealQuestionAnswer);
  const client = useQueryClient();
  const [corrections, setCorrections] = useState<Record<string, Correction> | null>(null);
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
        const { is_correct } = z.object({ is_correct: z.boolean() }).parse(response);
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
      toast.error(error instanceof Error ? error.message : "Não foi possível corrigir.");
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
      <p className="py-10 text-center text-sm text-muted-foreground" role="status">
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
        <img src={medalhaoLobo} alt="" className="h-12 w-12 rounded-full object-cover" />
        <PrintButton label="Imprimir gabarito comentado (PDF)" />
        <p className="text-sm text-muted-foreground">
          Prova concluída. Cada erro revisado vira acerto na próxima — a matilha segue contigo.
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
                  {b.correct} C · {b.wrong} E · {b.blank} em branco · líquida {b.net} de {b.total}{" "}
                  itens
                </span>
              </div>
            ))}
          </div>
          {exam.coverage && exam.coverage.some((c) => c.included < c.target) && (
            <p className="mt-2 text-xs text-muted-foreground">
              Prova montada com o acervo atual:{" "}
              {exam.coverage
                .filter((c) => c.included < c.target)
                .map((c) => `${c.subject} ${c.included}/${c.target}`)
                .join(" · ")}
              . Conforme novas questões forem publicadas, a prova se completa sozinha.
            </p>
          )}
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold">Por disciplina</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Toque numa disciplina para continuar praticando nela — cada clique vira treino.
        </p>
        <div className="mt-2 divide-y divide-border">
          {bySubject.map((s) => (
            <Link
              key={s.subject}
              to="/questoes"
              search={{ disciplina: s.subject }}
              aria-label={`Praticar questões de ${s.subject} no Banco de Questões`}
              className="group -mx-2 flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-3 text-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="font-medium">{s.subject}</span>
              <span className="flex items-center gap-1 font-tabular text-muted-foreground">
                {s.correct} C · {s.wrong} E · {s.blank} em branco · líquida {s.net}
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
            <div key={e.question.id} className="rounded-lg border border-border bg-card p-4">
              <p
                className={cn(
                  "text-xs font-semibold",
                  !c ? "text-muted-foreground" : c.isCorrect ? "text-success" : "text-destructive",
                )}
              >
                Item {i + 1} · {!c ? "Em branco" : c.isCorrect ? "Acerto" : "Erro"}
              </p>
              <p className="mt-2 break-words text-sm">{e.question.prompt}</p>
              {c ? (
                <p className="mt-2 break-words text-sm text-muted-foreground">
                  <strong>Gabarito: {e.question.options[c.correctIndex]}.</strong> {c.explanation}
                </p>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  O gabarito só é liberado para itens respondidos.
                </p>
              )}
              <p className="mt-2 text-xs text-muted-foreground">Fonte: {e.question.source}</p>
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
  const groups: { block: string; subject: string; items: { entry: Entry; number: number }[] }[] =
    [];
  exam.entries.forEach((entry, i) => {
    const block = blockOfSubject(entry.question.subject) ?? "—";
    const last = groups[groups.length - 1];
    if (last && last.block === block && last.subject === entry.question.subject)
      last.items.push({ entry, number: i + 1 });
    else groups.push({ block, subject: entry.question.subject, items: [{ entry, number: i + 1 }] });
  });
  return (
    <div className="print-only" aria-hidden="true">
      <header>
        <img src={medalhaoLobo} alt="" width={120} height={120} />
        <BrandMark />
        <p>PRF TÁTICO — PLATAFORMA DE PREPARAÇÃO</p>
        <h1>{exam.mode === "prova-completa" ? "Prova completa" : "Simulado"} — Certo ou Errado</h1>
        <p>
          {exam.entries.length} itens · Nota líquida: acerto +1, erro −1, em branco 0 · Questões
          inéditas verificadas da plataforma (IA verificada), não é prova oficial.
        </p>
        <p>Nome: ________________________________________ Data: ____/____/________</p>
        <h2>Instruções</h2>
        <ol>
          <li>Leia cada item e marque Certo ou Errado na folha de respostas.</li>
          <li>Item em branco vale 0; erro desconta 1 ponto. Marque com estratégia.</li>
          <li>Confira a numeração: caderno e folha de respostas seguem a mesma ordem.</li>
        </ol>
      </header>
      {groups.map((group) => (
        <section key={`${group.block}-${group.subject}-${group.items[0]!.number}`}>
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
                    Gabarito: {entry.question.options[corrections[entry.question.id]!.correctIndex]}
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
        <img src={medalhaoLobo} alt="" width={64} height={64} />
        <BrandMark />
        <h2>Folha de respostas</h2>
        <p>Nome: ________________________________________ Data: ____/____/________</p>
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
          <img src={medalhaoLobo} alt="" width={48} height={48} /> PRF TÁTICO — Estude com método.
          Avance com precisão.
        </p>
      </section>
    </div>
  );
}
