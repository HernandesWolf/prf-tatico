import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Trash2 } from "lucide-react";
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
export function ErrorsStudy() {
  const { data } = useStudy();
  const [search, setSearch] = useState("");
  const [cause, setCause] = useState("all");
  const [subject, setSubject] = useState("all");
  const [cycle, setCycle] = useState("all");
  const [status, setStatus] = useState("open");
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
      <div className="flex flex-wrap gap-8 border-b border-border py-4">
        {[
          ["Para revisar", m.openErrors],
          ["Para transformar em acerto", m.recurringErrors],
          ["Resolvidos", data.errors.filter((e) => e.resolved).length],
        ].map(([label, value]) => (
          <div key={label}>
            <p className="font-tabular text-3xl text-primary">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      {m.recurringErrors > 0 && (
        <div className="flex items-start gap-3 border-l-2 border-primary bg-primary/5 p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="text-sm">
            {m.recurringErrors} erro(s) voltaram mais de uma vez — é o mapa mais direto do que
            fortalecer. Revise a fundamentação, identifique a causa e transforme em acerto antes de
            repetir as questões.
          </p>
        </div>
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
        />
      ) : (
        <div className="divide-y divide-border">
          {filtered.map((e) => {
            const question = data.questions.find((q) => q.id === e.question_id);
            return (
              <article key={e.id} className="space-y-3 py-6">
                <div className="flex flex-wrap justify-between gap-2">
                  <p className="font-tabular text-xs text-primary">
                    {e.subject} · {e.edital_code}
                  </p>
                  <span className="text-xs text-muted-foreground">
                    {e.occurrences} ocorrência(s) · {formatStudyDate(e.last_error_at)}
                  </span>
                </div>
                <h2 className="whitespace-pre-wrap break-words text-lg font-medium">
                  {e.description}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {e.topic} · {ERROR_CAUSES[e.cause as keyof typeof ERROR_CAUSES] ?? e.cause} ·{" "}
                  {e.resolved ? "Resolvido" : "Em aberto"} ·{" "}
                  {question ? "Registro automático" : "Registro manual"}
                </p>
                {e.correction && (
                  <div className="border-l-2 border-success/40 pl-4">
                    <p className="text-xs font-semibold text-success">Correção</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                      {e.correction}
                    </p>
                  </div>
                )}
                {e.reference && (
                  <p className="break-words text-xs text-muted-foreground">
                    Referência: {e.reference}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <ErrorForm key={`${e.id}-${e.resolved}`} entry={e} />
                  {question && <CardForm question={question} suggestedAnswer={e.correction} />}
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
