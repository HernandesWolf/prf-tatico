import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Check, CheckCircle2, Lightbulb, Loader2 } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  listPracticeQuestionsPage,
  revealQuestionAnswer,
  submitAnswer,
  type PracticeQuestionCatalogItem,
} from "@/lib/pedagogy.functions";
import { queryKeys } from "@/lib/queries";
import { lessonFor, nextSubject, pickQuestions, SESSION_SIZE } from "@/lib/study-session";
import { useDailyStudy } from "@/lib/use-daily-study";
import { cn } from "@/lib/utils";

const BIG_BUTTON = "h-auto min-h-14 w-full whitespace-normal py-3 text-lg font-bold";
const CARD = "rounded-2xl border border-border/60 bg-card p-5 sm:p-7";

export function QuickSession() {
  const day = useDailyStudy();
  const listFn = useServerFn(listPracticeQuestionsPage);
  const client = useQueryClient();
  // Fixa o assunto: virar a meia-noite não pode trocar as questões no meio.
  const [subject, setSubject] = useState<string | null>(null);
  useEffect(() => {
    if (!day.loading) setSubject((current) => current ?? day.subject);
  }, [day.loading, day.subject]);

  // Uma sessão não muda no meio: sem refetch ao trocar de aplicativo.
  const session = useQuery({
    queryKey: ["quick-session", day.userId, subject],
    queryFn: () =>
      pickQuestions<PracticeQuestionCatalogItem>(subject as string, async (filters) => {
        const page = await listFn({ data: { page: 0, pageSize: SESSION_SIZE, ...filters } });
        return page.items;
      }),
    enabled: subject !== null,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });

  const [step, setStep] = useState<"lesson" | number | "done">("lesson");
  const [hits, setHits] = useState(0);
  const [answered, setAnswered] = useState(0);

  // Chaves obrigatórias: em navegadores novos o scrollTo devolve uma Promise.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  // Atualiza o Início mesmo que a pessoa saia antes do fim.
  useEffect(
    () => () => {
      for (const queryKey of [
        queryKeys.studySessions,
        queryKeys.editalProgress,
        ["pedagogy-metrics"],
        ["question-catalog-page"],
      ]) {
        void client.invalidateQueries({ queryKey });
      }
    },
    [client],
  );

  if (session.isPending) {
    return (
      <div role="status" className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <p className="text-base text-muted-foreground">Separando suas questões…</p>
      </div>
    );
  }

  const questions = session.data?.questions ?? [];

  if (session.isError || questions.length === 0) {
    return (
      <Shell>
        <section className={CARD}>
          <h1 className="font-display text-xl font-semibold">
            Não deu para carregar as questões agora
          </h1>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            Pode ser a internet. Nada do que você já fez foi perdido.
          </p>
          <Button className={cn(BIG_BUTTON, "mt-6")} onClick={() => void session.refetch()}>
            Tentar de novo
          </Button>
          <BackHome />
        </section>
      </Shell>
    );
  }

  const lesson = lessonFor(session.data?.subject ?? null);
  const count = questions.length;

  if (step === "lesson") {
    return (
      <Shell>
        <section className={CARD}>
          <p className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Lightbulb className="h-4 w-4" aria-hidden />
            Assunto de hoje
          </p>
          <h1 className="font-display mt-2 text-2xl font-semibold break-words">{lesson.subject}</h1>
          <p className="mt-3 text-base leading-relaxed">{lesson.text}</p>
          <p className="mt-4 text-sm text-muted-foreground">
            {count} {count === 1 ? "questão" : "questões"}, uma de cada vez. Pode errar à vontade.
          </p>
          <Button className={cn(BIG_BUTTON, "mt-6")} onClick={() => setStep(0)}>
            {day.hasHistory
              ? `Começar as ${count} questões`
              : `Fazer minhas ${count} primeiras questões`}
          </Button>
        </section>
      </Shell>
    );
  }

  if (step === "done") {
    const tomorrow = session.data?.subject
      ? nextSubject(session.data.subject, day.weakSubjects)
      : null;
    return (
      <Shell>
        <section className={cn(CARD, "text-center")} aria-live="polite">
          <CheckCircle2
            className="mx-auto h-16 w-16 text-success motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-500"
            aria-hidden
          />
          <h1 className="font-display mt-3 text-2xl font-semibold">
            {answered > 0 ? "Estudo de hoje feito" : "Você chegou ao fim"}
          </h1>
          {answered > 0 ? (
            <>
              <p className="mt-2 text-lg">
                Você acertou <strong>{hits}</strong> de {answered}.
              </p>
              <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                {hits === answered
                  ? "Mandou muito bem. Volte amanhã para manter o ritmo."
                  : "O que você errou ficou guardado no Caderno de Erros para rever depois. Aparecer já é metade do caminho."}
              </p>
            </>
          ) : (
            <p className="mt-2 text-base text-muted-foreground">
              Nenhuma resposta foi registrada desta vez.
            </p>
          )}
          {tomorrow && answered > 0 && (
            <p className="mt-4 rounded-xl bg-muted/60 p-3 text-base">
              Amanhã: <strong>{tomorrow}</strong>
            </p>
          )}
          <Button asChild className={cn(BIG_BUTTON, "mt-6")}>
            <Link to="/dashboard">Concluir por hoje</Link>
          </Button>
        </section>
      </Shell>
    );
  }

  const question = questions[step] as PracticeQuestionCatalogItem;
  return (
    <Shell>
      <div>
        <p className="text-base font-semibold">
          Questão {step + 1} de {count}
        </p>
        <div
          role="progressbar"
          aria-label="Progresso da sessão"
          aria-valuemin={1}
          aria-valuemax={count}
          aria-valuenow={step + 1}
          className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${((step + 1) / count) * 100}%` }}
          />
        </div>
      </div>
      <QuestionCard
        key={question.id}
        question={question}
        last={step + 1 === count}
        onAnswered={(correct) => {
          setAnswered((n) => n + 1);
          if (correct) setHits((n) => n + 1);
        }}
        onNext={() => setStep(step + 1 === count ? "done" : step + 1)}
      />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-xl space-y-4 break-words">{children}</div>;
}

function BackHome() {
  return (
    <p className="mt-4 text-center">
      <Link to="/dashboard" className="text-base text-muted-foreground underline">
        Voltar ao início
      </Link>
    </p>
  );
}

function QuestionCard({
  question: q,
  last,
  onAnswered,
  onNext,
}: {
  question: PracticeQuestionCatalogItem;
  last: boolean;
  onAnswered: (correct: boolean) => void;
  onNext: () => void;
}) {
  const submit = useServerFn(submitAnswer);
  const reveal = useServerFn(revealQuestionAnswer);
  const [attemptId] = useState(() => crypto.randomUUID());
  const [start] = useState(() => Date.now());
  const [choice, setChoice] = useState<number | null>(null);
  const [state, setState] = useState<"open" | "sending" | "failed">("open");
  const [result, setResult] = useState<{
    correct: boolean;
    correct_index: number;
    explanation: string;
  } | null>(null);
  const feedback = useRef<HTMLDivElement>(null);
  // Depois do primeiro envio a alternativa trava: o servidor guarda a
  // primeira resposta daquela tentativa.
  const locked = state !== "open" || result !== null;

  useEffect(() => {
    if (result) feedback.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  }, [result]);

  async function answer() {
    if (choice === null) return;
    setState("sending");
    try {
      const response = await submit({
        data: {
          question_id: q.id,
          selected_index: choice,
          duration_seconds: Math.min(86400, Math.floor((Date.now() - start) / 1000)),
          confidence: null,
          attempt_id: attemptId,
        },
      });
      const { is_correct } = z.object({ is_correct: z.boolean() }).parse(response);
      const key = await reveal({ data: { question_id: q.id, attempt_id: attemptId } });
      setResult({ correct: is_correct, ...key });
      onAnswered(is_correct);
    } catch {
      setState("failed");
    }
  }

  const letter = (i: number) =>
    q.question_type === "multipla_escolha" ? `${String.fromCharCode(65 + i)}. ` : "";

  return (
    <section className={CARD}>
      {q.question_type === "certo_errado" && (
        <p className="mb-3 text-sm text-muted-foreground">A frase abaixo está certa ou errada?</p>
      )}
      <p className="text-lg leading-relaxed whitespace-pre-wrap">{q.prompt}</p>
      <div role="radiogroup" aria-label="Sua resposta" className="mt-5 space-y-3">
        {q.options.map((option, i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={choice === i}
            disabled={locked}
            onClick={() => setChoice(i)}
            className={cn(
              "flex min-h-14 w-full items-center gap-3 rounded-xl border-2 border-border p-3 text-left text-base focus-visible:ring-2 focus-visible:ring-primary",
              choice === i && "border-primary bg-primary/10",
              result?.correct_index === i && "border-success bg-success/10",
            )}
          >
            <span className="min-w-0 flex-1">
              {letter(i)}
              {option}
            </span>
            {result?.correct_index === i && (
              <Check className="h-5 w-5 shrink-0 text-success" aria-label="resposta certa" />
            )}
          </button>
        ))}
      </div>

      {result ? (
        <div ref={feedback} className="mt-5 border-t border-border pt-5" aria-live="polite">
          <h2 className="text-lg font-semibold">
            {result.correct ? "Isso! Você acertou." : "Ainda não — e tudo bem."}
          </h2>
          <p className="mt-1 text-base">
            {result.correct ? "Guarde o motivo:" : "Veja o porquê, é assim que se aprende:"}
          </p>
          {!result.correct && (
            <p className="mt-3 text-base font-semibold">
              Resposta certa: {letter(result.correct_index)}
              {q.options[result.correct_index]}
            </p>
          )}
          <p className="mt-2 text-base leading-relaxed whitespace-pre-wrap">{result.explanation}</p>
          <p className="mt-3 text-sm text-muted-foreground">
            {q.origin_type === "ai_generated" && "Questão criada com ajuda de IA. "}
            {q.source}
            {q.source_url && (
              <>
                {" "}
                <a href={q.source_url} target="_blank" rel="noreferrer" className="underline">
                  Ver fonte
                </a>
              </>
            )}
          </p>
          <Button className={cn(BIG_BUTTON, "mt-5")} onClick={onNext}>
            {last ? "Ver meu resultado" : "Próxima questão"}
          </Button>
        </div>
      ) : (
        <>
          {state === "failed" && (
            <p role="alert" className="mt-4 text-base">
              Sua resposta não foi confirmada. Confira a internet e tente de novo.
            </p>
          )}
          <Button
            className={cn(BIG_BUTTON, "mt-5")}
            disabled={choice === null || state === "sending"}
            onClick={() => void answer()}
          >
            {state === "sending"
              ? "Conferindo…"
              : state === "failed"
                ? "Tentar de novo"
                : "Responder"}
          </Button>
          {state === "failed" && (
            <button
              type="button"
              onClick={onNext}
              className="mt-3 min-h-11 w-full text-base text-muted-foreground underline"
            >
              Pular esta questão
            </button>
          )}
        </>
      )}
    </section>
  );
}
