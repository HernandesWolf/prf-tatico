import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, ChevronRight, ExternalLink, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { deleteStudyEntry } from "@/lib/pedagogy.functions";
import { ERROR_CAUSES } from "@/lib/pedagogy-schemas";
import { calculatePedagogyMetrics } from "@/lib/readiness-engine";
import { ErrorForm, CardForm } from "./StudyForms";
import { StudyHeader, StudySelect, EmptyStudy, useStudy, formatStudyDate } from "./StudyShared";
export function DeleteEntry({ id, kind }: { id: string; kind: "error" | "card" }) {
  const { act } = useStudy();
  const run = useServerFn(deleteStudyEntry);
  const [busy, setBusy] = useState(false);
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={kind === "error" ? "Excluir erro" : "Excluir flashcard"}
          title="Excluir"
        >
          <Trash2 className="text-muted-foreground" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir este registro?</AlertDialogTitle>
          <AlertDialogDescription>
            {kind === "card"
              ? "O cartão e seu histórico de revisões serão removidos."
              : "A anotação de erro será removida. Suas respostas continuam no histórico."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await act(() => run({ data: { id, kind } }), "Registro excluído.");
              setBusy(false);
            }}
          >
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
export type ErrorStatusFilter = "open" | "all" | "resolved" | "recurring";

const metricButtonClass =
  "group cursor-pointer rounded-lg px-3 py-2 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
const chipButtonClass =
  "cursor-pointer rounded-md px-1.5 py-0.5 underline-offset-2 transition-colors hover:bg-muted/60 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export function ErrorsStudy({ initialStatus = "open" }: { initialStatus?: ErrorStatusFilter }) {
  const { data } = useStudy();
  const [search, setSearch] = useState("");
  const [cause, setCause] = useState("all");
  const [subject, setSubject] = useState("all");
  const [cycle, setCycle] = useState("all");
  const [status, setStatus] = useState<string>(initialStatus);
  const m = calculatePedagogyMetrics(data);
  const filtered = data.errors.filter(
    (e) =>
      (cause === "all" || e.cause === cause) &&
      (subject === "all" || e.subject === subject) &&
      (cycle === "all" || e.edital_code === cycle) &&
      (status === "all" ||
        (status === "open" && !e.resolved) ||
        (status === "resolved" && e.resolved) ||
        (status === "recurring" && e.occurrences > 1)) &&
      `${e.description} ${e.topic} ${e.correction}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="space-y-6">
      <StudyHeader title="Caderno de Erros" active="/erros">
        <ErrorForm />
      </StudyHeader>
      <div className="flex flex-wrap gap-2 border-b border-border py-4 sm:gap-6">
        {(
          [
            ["Para revisar", m.openErrors, "open"],
            ["Para transformar em acerto", m.recurringErrors, "recurring"],
            ["Resolvidos", data.errors.filter((e) => e.resolved).length, "resolved"],
          ] as const
        ).map(([label, value, filter]) => (
          <button
            key={label}
            type="button"
            onClick={() => setStatus(filter)}
            aria-pressed={status === filter}
            aria-label={`Mostrar erros: ${label.toLowerCase()}`}
            className={metricButtonClass}
          >
            <span className="font-tabular flex items-center gap-1 text-3xl text-primary">
              {value}
              <ChevronRight className="h-5 w-5 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">{label}</span>
          </button>
        ))}
      </div>
      {m.recurringErrors > 0 && (
        <button
          type="button"
          onClick={() => setStatus("recurring")}
          aria-label="Ver os erros para transformar em acerto"
          className="group flex w-full cursor-pointer items-start gap-3 border-l-2 border-primary bg-primary/5 p-4 text-left transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span className="text-sm">
            {m.recurringErrors} erro(s) voltaram mais de uma vez — é o mapa mais direto do que
            fortalecer. Revise a fundamentação, identifique a causa e transforme em acerto antes de
            repetir as questões.
            <span className="mt-1 flex items-center gap-1 text-xs font-medium text-primary">
              Ver esses erros
              <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </span>
        </button>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <div className="space-y-1.5">
          <label htmlFor="errors-search" className="text-xs text-muted-foreground">
            Buscar erro
          </label>
          <Input id="errors-search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <StudySelect
          label="Causa-raiz"
          value={cause}
          onChange={setCause}
          options={[
            { value: "all", label: "Todas" },
            ...Object.entries(ERROR_CAUSES).map(([value, label]) => ({ value, label })),
          ]}
        />
        <StudySelect
          label="Disciplina"
          value={subject}
          onChange={setSubject}
          options={[
            { value: "all", label: "Todas" },
            ...Array.from(new Set(data.errors.map((e) => e.subject))).map((v) => ({
              value: v,
              label: v,
            })),
          ]}
        />
        <StudySelect
          label="Referência / Ciclo"
          value={cycle}
          onChange={setCycle}
          options={[
            { value: "all", label: "Todos" },
            ...data.references.map((r) => ({ value: r.code, label: r.code })),
          ]}
        />
        <StudySelect
          label="Situação"
          value={status}
          onChange={setStatus}
          options={[
            { value: "open", label: "Para revisar" },
            { value: "all", label: "Todos" },
            { value: "resolved", label: "Resolvidos" },
            { value: "recurring", label: "Para transformar em acerto" },
          ]}
        />
      </div>
      {!filtered.length ? (
        <EmptyStudy
          title="Nenhum erro nesta seleção"
          detail="As questões respondidas incorretamente entram aqui automaticamente; registros manuais também ficam disponíveis."
        >
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearch("");
                setCause("all");
                setSubject("all");
                setCycle("all");
                setStatus("all");
              }}
            >
              Limpar filtros e ver todos
            </Button>
            <Button asChild>
              <Link to="/questoes">
                Praticar questões
                <ChevronRight />
              </Link>
            </Button>
          </div>
        </EmptyStudy>
      ) : (
        <div className="divide-y divide-border">
          {filtered.map((e) => {
            const question = data.questions.find((q) => q.id === e.question_id);
            return (
              <article key={e.id} className="space-y-3 py-6">
                <div className="flex flex-wrap justify-between gap-2">
                  <Link
                    to="/questoes"
                    search={{ disciplina: e.subject }}
                    aria-label={`Praticar questões de ${e.subject} no Banco de Questões`}
                    className="group -mx-1.5 inline-flex cursor-pointer items-center gap-0.5 rounded-md px-1.5 py-1 font-tabular text-xs text-primary transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {e.subject} · {e.edital_code}
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  <span className="text-xs text-muted-foreground">
                    {e.occurrences} ocorrência(s) · {formatStudyDate(e.last_error_at)}
                  </span>
                </div>
                <h2 className="whitespace-pre-wrap break-words text-lg font-medium">
                  {e.description}
                </h2>
                <p className="flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
                  {e.topic ? (
                    <button
                      type="button"
                      onClick={() => setSearch(e.topic)}
                      aria-label={`Filtrar erros pelo tema ${e.topic}`}
                      className={chipButtonClass}
                    >
                      {e.topic}
                    </button>
                  ) : null}
                  {e.topic ? <span aria-hidden="true">·</span> : null}
                  <button
                    type="button"
                    onClick={() => setCause(e.cause)}
                    aria-label={`Filtrar erros pela causa ${ERROR_CAUSES[e.cause as keyof typeof ERROR_CAUSES] ?? e.cause}`}
                    className={chipButtonClass}
                  >
                    {ERROR_CAUSES[e.cause as keyof typeof ERROR_CAUSES] ?? e.cause}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span>
                    {e.resolved ? "Resolvido" : "Em aberto"} ·{" "}
                    {question ? "Registro automático" : "Registro manual"}
                  </span>
                </p>
                {e.correction && (
                  <div className="border-l-2 border-success/40 pl-4">
                    <p className="text-xs font-semibold text-success">Correção</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                      {e.correction}
                    </p>
                  </div>
                )}
                {e.reference &&
                  (/^https?:\/\//i.test(e.reference.trim()) ? (
                    <a
                      href={e.reference.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Abrir a referência deste erro em nova aba"
                      className="inline-flex cursor-pointer items-center gap-1 break-all rounded-md text-xs text-primary underline-offset-2 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Referência: {e.reference}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  ) : (
                    <p className="break-words text-xs text-muted-foreground">
                      Referência: {e.reference}
                    </p>
                  ))}
                <div className="flex flex-wrap items-center gap-2">
                  <ErrorForm key={`${e.id}-${e.resolved}`} entry={e} />
                  {question && <CardForm question={question} suggestedAnswer={e.correction} />}
                  <Button asChild variant="ghost" size="sm">
                    <Link
                      to="/questoes"
                      search={{ disciplina: e.subject }}
                      aria-label={`Transformar em acerto: praticar questões de ${e.subject}`}
                    >
                      Transformar em acerto
                      <ChevronRight />
                    </Link>
                  </Button>
                  {question?.source_url && /^https?:\/\//i.test(question.source_url) && (
                    <a
                      href={question.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Abrir a fonte da questão vinculada em nova aba"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-primary underline-offset-2 transition-colors hover:bg-muted/60 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Fonte da questão
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <DeleteEntry id={e.id} kind="error" />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
