import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PrintButton } from "@/components/PrintButton";
import {
  examSheetOverviewQueryOptions,
  examSheetStatusQueryOptions,
} from "@/lib/exam-sheets-queries";
import { submitExamSheet } from "@/lib/exam-sheets.functions";
import {
  bookletLabel,
  formatDuration,
  sheetItems,
  summarizeByDiscipline,
  toggleBooklet,
  type BookletStatus,
  type ExamSessionSummary,
  type SheetResult,
} from "@/lib/exam-sheet";
import { getBlueprint, listExamEditions } from "@/lib/library-catalog";
import { cn } from "@/lib/utils";

type Mark = "C" | "E";
type Draft = {
  attemptId: string;
  booklets: string[];
  answers: Record<string, Mark>;
  startedAt: number;
};

const draftKey = (sessionId: string) => `prf-tatico:folha:${sessionId}`;

// O rascunho é uma conveniência por navegador; a tentativa só existe de verdade depois de enviada.
function readDraft(sessionId: string): Draft | null {
  try {
    const raw = window.localStorage.getItem(draftKey(sessionId));
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}
function writeDraft(sessionId: string, draft: Draft | null) {
  try {
    if (draft) window.localStorage.setItem(draftKey(sessionId), JSON.stringify(draft));
    else window.localStorage.removeItem(draftKey(sessionId));
  } catch {
    /* sem armazenamento local: o aluno só perde a retomada automática */
  }
}

export function AnswerSheetPage() {
  const { data: overview } = useSuspenseQuery(examSheetOverviewQueryOptions());
  const [sessionId, setSessionId] = useState<string | null>(overview.sessions[0]?.id ?? null);
  const session = overview.sessions.find((s) => s.id === sessionId) ?? null;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="font-tabular text-xs text-primary">PROVAS ANTERIORES</p>
        <h1 className="text-3xl font-bold">Folha de Respostas</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Abra o caderno oficial, marque Certo ou Errado aqui e receba a correção pelo gabarito
          revisado, com a nota por disciplina. Tudo fica no seu histórico.
        </p>
        <PrintButton label="Imprimir folha / PDF" />
      </header>

      {!overview.sessions.length ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 py-10 text-center">
          <ClipboardCheck className="h-10 w-10 text-primary/50" />
          <h2 className="text-xl font-semibold">Nenhuma prova liberada ainda</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            A correção só fica disponível depois que a equipe editorial confere e publica o gabarito
            definitivo de cada prova. Assim você nunca é corrigido por um gabarito não verificado.
          </p>
          <Link
            to="/biblioteca"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Enquanto isso, veja as provas na Biblioteca
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          {overview.sessions.length > 1 && (
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Provas">
              {overview.sessions.map((s) => (
                <Button
                  key={s.id}
                  role="tab"
                  aria-selected={s.id === sessionId}
                  variant={s.id === sessionId ? "default" : "outline"}
                  onClick={() => setSessionId(s.id)}
                >
                  {s.contest_code} {s.exam_year}
                </Button>
              ))}
            </div>
          )}
          {session && <SessionSheet key={session.id} session={session} />}
          <History
            sessions={overview.sessions}
            attempts={overview.attempts}
            onOpen={(id) => {
              setSessionId(id);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      )}
    </div>
  );
}

function SessionSheet({ session }: { session: ExamSessionSummary }) {
  const {
    data: status,
    isLoading,
    isError,
    refetch,
  } = useQuery(examSheetStatusQueryOptions(session.id));
  const [draft, setDraft] = useState<Draft | null>(() => readDraft(session.id));
  const [result, setResult] = useState<SheetResult | null>(null);

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando gabaritos…</p>;
  if (isError || !status)
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">Não foi possível carregar esta prova.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Tentar de novo
        </Button>
      </div>
    );
  if (result)
    return (
      <ResultView
        session={session}
        result={result}
        onRestart={() => {
          setResult(null);
          setDraft(null);
        }}
      />
    );
  if (draft)
    return (
      <SheetForm
        session={session}
        status={status}
        draft={draft}
        onDraft={(d) => {
          writeDraft(session.id, d);
          setDraft(d);
        }}
        onCancel={() => {
          writeDraft(session.id, null);
          setDraft(null);
        }}
        onDone={(r) => {
          writeDraft(session.id, null);
          setDraft(null);
          setResult(r);
        }}
      />
    );
  return (
    <StartPanel
      session={session}
      status={status}
      onStart={(booklets) => {
        const d: Draft = {
          attemptId: crypto.randomUUID(),
          booklets,
          answers: {},
          startedAt: Date.now(),
        };
        writeDraft(session.id, d);
        setDraft(d);
      }}
    />
  );
}

function StartPanel({
  session,
  status,
  onStart,
}: {
  session: ExamSessionSummary;
  status: BookletStatus[];
  onStart: (booklets: string[]) => void;
}) {
  const [selected, setSelected] = useState<string[]>(() =>
    status.map((b) => b.booklet_code).slice(0, 1),
  );
  const edition = useMemo(
    () => listExamEditions().find((e) => e.examYear === session.exam_year),
    [session.exam_year],
  );
  const total = sheetItems(selected, status).length;

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">
          {session.contest_name} — {session.board} {session.exam_year}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Escolha os cadernos que você vai resolver. Inglês e Espanhol não podem ser combinados.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {status.map((b) => {
          const on = selected.includes(b.booklet_code);
          const official = edition?.documents.find(
            (d) => d.documentKind === "question_booklet" && d.bookletCode === b.booklet_code,
          );
          return (
            <div
              key={b.booklet_code}
              className={cn(
                "space-y-3 rounded-lg border p-4 transition-colors focus-within:ring-2 focus-within:ring-primary",
                on ? "border-primary bg-primary/5" : "border-border hover:border-primary/60",
              )}
            >
              <label className="-m-2 flex cursor-pointer items-start gap-3 rounded-md p-2">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-[var(--primary)]"
                  checked={on}
                  onChange={() => setSelected((cur) => toggleBooklet(cur, b.booklet_code, status))}
                />
                <span className="space-y-1">
                  <span className="block font-medium">{bookletLabel(b.booklet_code)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {b.item_count} itens · gabarito{" "}
                    {b.key_status === "rectified" ? "retificado" : "definitivo"} v{b.version_number}
                    {b.annulled_count > 0 && ` · ${b.annulled_count} anulado(s)`}
                  </span>
                </span>
              </label>
              {official && (
                <a
                  href={official.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded text-xs text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Abrir caderno oficial <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Button disabled={!total} onClick={() => onStart(selected)}>
          <Play /> Iniciar com {total} itens
        </Button>
        <p className="text-xs text-muted-foreground">
          O cronômetro começa ao iniciar e o rascunho fica salvo neste navegador.
        </p>
      </div>
    </section>
  );
}

function SheetForm({
  session,
  status,
  draft,
  onDraft,
  onCancel,
  onDone,
}: {
  session: ExamSessionSummary;
  status: BookletStatus[];
  draft: Draft;
  onDraft: (d: Draft) => void;
  onCancel: () => void;
  onDone: (r: SheetResult) => void;
}) {
  const queryClient = useQueryClient();
  const submit = useServerFn(submitExamSheet);
  const items = useMemo(() => sheetItems(draft.booklets, status), [draft.booklets, status]);
  const [elapsed, setElapsed] = useState(() => Math.floor((Date.now() - draft.startedAt) / 1000));
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    const id = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - draftRef.current.startedAt) / 1000)),
      1000,
    );
    return () => window.clearInterval(id);
  }, []);

  const marked = Object.keys(draft.answers).length;
  const blanks = items.length - marked;

  function mark(item: number, value: Mark) {
    const answers = { ...draft.answers };
    if (answers[String(item)] === value) delete answers[String(item)];
    else answers[String(item)] = value;
    onDraft({ ...draft, answers });
  }

  async function send() {
    setBusy(true);
    try {
      const r = await submit({
        data: {
          attempt_id: draft.attemptId,
          session_id: session.id,
          booklets: draft.booklets,
          answers: draft.answers,
          duration_seconds: Math.min(elapsed, 86400),
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["exam-sheet-overview"] });
      toast.success("Folha corrigida.");
      onDone(r);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível corrigir a folha.");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <section className="space-y-5">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/95 py-3 backdrop-blur">
        <div className="flex items-center gap-4 text-sm">
          <span className="font-tabular inline-flex items-center gap-1.5 text-primary">
            <Timer className="h-4 w-4" /> {formatDuration(elapsed)}
          </span>
          <span className="text-muted-foreground">
            {marked}/{items.length} marcados
          </span>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onCancel}>
            <RotateCcw /> Descartar
          </Button>
          <Button onClick={() => setConfirming(true)} disabled={!marked}>
            <CheckCircle2 /> Corrigir
          </Button>
        </div>
      </div>

      <ol className="grid gap-x-8 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(({ item }) => {
          const value = draft.answers[String(item)];
          return (
            <li
              key={item}
              className="flex items-center justify-between gap-3 border-b border-border/60 py-1.5"
            >
              <span className="font-tabular w-10 text-sm text-muted-foreground">{item}</span>
              <div className="flex gap-1.5" role="group" aria-label={`Item ${item}`}>
                {(["C", "E"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={value === m}
                    aria-label={`Item ${item}: ${m === "C" ? "Certo" : "Errado"}`}
                    onClick={() => mark(item, m)}
                    className={cn(
                      "h-9 w-12 cursor-pointer rounded-md border text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      value === m
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:border-primary/60 hover:bg-muted/60",
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ol>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Corrigir agora?</AlertDialogTitle>
            <AlertDialogDescription>
              {blanks > 0
                ? `${blanks} item(ns) em branco valem 0 ponto. `
                : "Todos os itens foram marcados. "}
              Depois de enviar, a tentativa fica registrada e não pode ser editada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={send}>
              {busy ? "Corrigindo…" : "Corrigir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function ResultView({
  session,
  result,
  onRestart,
}: {
  session: ExamSessionSummary;
  result: SheetResult;
  onRestart: () => void;
}) {
  const blueprint = useMemo(
    () => (session.contest_code === "PRF" && session.exam_year === 2021 ? getBlueprint() : null),
    [session],
  );
  const rows = useMemo(
    () => (blueprint ? summarizeByDiscipline(result.item_results, blueprint.disciplines) : []),
    [blueprint, result.item_results],
  );
  const wrong = result.item_results.filter((r) => r.result === "wrong");
  const annulled = result.item_results.filter((r) => r.result === "annulled");

  return (
    <section className="space-y-8">
      <div className="grid grid-cols-2 gap-y-4 border-b border-border pb-6 sm:grid-cols-5">
        {(
          [
            ["Nota líquida", result.net_score],
            ["Acertos", result.correct_count],
            ["Erros", result.wrong_count],
            ["Em branco", result.blank_count],
            ["Tempo", formatDuration(result.duration_seconds)],
          ] as const
        ).map(([label, value]) =>
          label === "Erros" && result.wrong_count > 0 ? (
            <Link
              key={label}
              to="/erros"
              aria-label={`Ver seus ${result.wrong_count} erros no Caderno de Erros`}
              className="group border-l-2 border-primary/40 pl-3 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <p className="font-tabular text-3xl text-primary">{value}</p>
              <p className="mt-1 flex items-center gap-0.5 text-xs text-muted-foreground group-hover:text-primary">
                {label}
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </p>
            </Link>
          ) : (
            <div key={label} className="border-l-2 border-primary/40 pl-3">
              <p className="font-tabular text-3xl text-primary">{value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{label}</p>
            </div>
          ),
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Regra aplicada: concordância com o gabarito +1, discordância −1, branco 0.
        {result.annulled_count > 0 &&
          ` ${result.annulled_count} item(ns) anulado(s) não entram na nota; confira no edital como a banca trata anulações.`}
      </p>

      {rows.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Por disciplina</h2>
          <p className="text-xs text-muted-foreground">
            Toque numa disciplina para praticar questões dela agora.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4 font-normal">Disciplina</th>
                  <th className="px-2 font-normal">Itens</th>
                  <th className="px-2 font-normal">Acertos</th>
                  <th className="px-2 font-normal">Erros</th>
                  <th className="px-2 font-normal">Branco</th>
                  <th className="px-2 font-normal">Líquida</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.discipline} className="transition-colors hover:bg-muted/50">
                    <td className="py-2 pr-4">
                      <Link
                        to="/questoes"
                        search={{ disciplina: r.discipline }}
                        aria-label={`Praticar questões de ${r.discipline} no Banco de Questões`}
                        className="group inline-flex items-center gap-1 font-medium hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {r.discipline}
                        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                      </Link>
                    </td>
                    <td className="font-tabular px-2">{r.total}</td>
                    <td className="font-tabular px-2">{r.correct}</td>
                    <td className="font-tabular px-2">{r.wrong}</td>
                    <td className="font-tabular px-2">{r.blank}</td>
                    <td className="font-tabular px-2 font-semibold">{r.net}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            Distribuição por disciplina conforme o raio-X da prova (dado compilado, a conferir com o
            edital).
          </p>
        </div>
      )}

      {wrong.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Itens que você errou</h2>
          <ul className="flex flex-wrap gap-2">
            {wrong.map((r) => (
              <li key={r.item}>
                <Badge variant="outline" className="font-tabular">
                  {r.item}: você {r.answer} · gabarito {r.key}
                </Badge>
              </li>
            ))}
          </ul>
          <Link
            to="/erros"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Transformar esses erros em acertos no Caderno de Erros
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      )}
      {annulled.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Anulados: {annulled.map((r) => r.item).join(", ")}.
        </p>
      )}

      <Button onClick={onRestart}>
        <RotateCcw /> Nova tentativa
      </Button>
    </section>
  );
}

function History({
  sessions,
  attempts,
  onOpen,
}: {
  sessions: ExamSessionSummary[];
  onOpen: (sessionId: string) => void;
  attempts: Array<{
    id: string;
    exam_session_id: string;
    net_score: number;
    correct_count: number;
    wrong_count: number;
    blank_count: number;
    duration_seconds: number;
    submitted_at: string;
  }>;
}) {
  if (!attempts.length) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Seu histórico</h2>
      <p className="text-xs text-muted-foreground">
        Toque numa tentativa para abrir a prova e refazê-la quando quiser.
      </p>
      <ul className="divide-y divide-border">
        {attempts.map((a) => {
          const s = sessions.find((x) => x.id === a.exam_session_id);
          const label = s ? `${s.contest_code} ${s.exam_year}` : "Prova";
          return (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => onOpen(a.exam_session_id)}
                aria-label={`Abrir a prova ${label} para refazer`}
                className="group -mx-2 flex w-[calc(100%+1rem)] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-3 text-left text-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span>
                  {label} ·{" "}
                  {new Date(a.submitted_at).toLocaleString("pt-BR", {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </span>
                <span className="flex items-center gap-1 font-tabular text-muted-foreground">
                  líquida <strong className="text-foreground">{a.net_score}</strong> ·{" "}
                  {a.correct_count}C / {a.wrong_count}E / {a.blank_count} branco ·{" "}
                  {formatDuration(a.duration_seconds)}
                  <ChevronRight className="h-4 w-4 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
