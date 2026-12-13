import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, ExternalLink } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QuestionForm } from "@/components/pedagogy/StudyForms";
import { ExamEditorialWorkbench } from "@/components/exams/ExamEditorialWorkbench";
import { editorialQuestionsQueryOptions } from "@/lib/pedagogy-queries";
import { importHistoricalSources, transitionEditorialQuestion } from "@/lib/pedagogy.functions";

const STATUS_LABELS: Record<string, string> = {
  draft: "Rascunho",
  in_review: "Em revisão",
  published: "Publicado",
  rejected: "Rejeitado",
  retired: "Retirado",
};

export type EditorialStatusFilter = "all" | "draft" | "in_review" | "published" | "rejected";

export function EditorialConsole({
  initialStatus = "all",
}: {
  initialStatus?: EditorialStatusFilter;
}) {
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const {
    data: questions = [],
    isLoading,
    isError,
    refetch,
  } = useQuery(editorialQuestionsQueryOptions());
  const transition = useServerFn(transitionEditorialQuestion);
  const importSources = useServerFn(importHistoricalSources);
  const importMutation = useMutation({
    mutationFn: () => importSources(),
    onSuccess: (result) =>
      toast.success(
        `Importação concluída: ${result.sessions_inserted} sessões e ${result.documents_inserted} documentos novos; ${result.documents_existing} já existiam. Nenhum arquivo foi baixado ou publicado.`,
      ),
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Não foi possível importar as fontes oficiais.",
      ),
  });
  const mutation = useMutation({
    mutationFn: (input: {
      id: string;
      nextStatus: "draft" | "in_review" | "published" | "rejected" | "retired";
    }) => transition({ data: input }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["editorial-questions"] });
      await queryClient.invalidateQueries({ queryKey: ["pedagogy"] });
      toast.success("Fluxo editorial atualizado.");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar a questão."),
  });

  const visibleQuestions = questions.filter(
    (question) =>
      (statusFilter === "all" || question.editorial_status === statusFilter) &&
      (!subjectFilter || question.subject === subjectFilter),
  );
  const hasQueueFilter = statusFilter !== "all" || subjectFilter !== null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-tabular text-xs tracking-[0.18em] text-primary uppercase">
            Equipe editorial · Catálogo institucional
          </p>
          <h1 className="mt-2 text-3xl font-bold">Central Editorial</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Cadastre questões da plataforma, importe referências oficiais de provas, revise
            proveniência e direitos de uso e publique somente conteúdo validado. A importação
            registra metadados; não baixa nem hospeda PDFs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={importMutation.isPending}
            onClick={() => importMutation.mutate()}
          >
            {importMutation.isPending ? "Importando fontes…" : "Importar fontes oficiais"}
          </Button>
          <QuestionForm />
        </div>
      </header>

      <ExamEditorialWorkbench />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["draft", "in_review", "published", "rejected"] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(statusFilter === status ? "all" : status)}
            aria-pressed={statusFilter === status}
            aria-label={`Filtrar a fila editorial por ${(STATUS_LABELS[status] ?? status).toLowerCase()}`}
            className="group cursor-pointer rounded-lg border border-border bg-card p-4 text-left transition-colors hover:border-primary/60 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
              {STATUS_LABELS[status]}
              <ChevronRight className="h-4 w-4 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
            </span>
            <span className="font-tabular mt-1 block text-2xl font-semibold">
              {questions.filter((question) => question.editorial_status === status).length}
            </span>
          </button>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Fila de conteúdo</h2>
            <p className="text-xs text-muted-foreground">
              Até 100 registros mais recentes do catálogo institucional.
              {hasQueueFilter &&
                ` Mostrando ${visibleQuestions.length} de ${questions.length} nesta seleção.`}
            </p>
            {hasQueueFilter && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setSubjectFilter(null);
                }}
                className="mt-1 cursor-pointer rounded-md px-1.5 py-0.5 text-xs font-medium text-primary underline-offset-2 transition-colors hover:bg-muted/60 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Limpar filtros da fila
                {subjectFilter ? ` (disciplina: ${subjectFilter})` : ""}
              </button>
            )}
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
            Atualizar fila
          </Button>
        </div>

        {isLoading ? (
          <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
            Carregando fila editorial…
          </div>
        ) : isError ? (
          <div className="rounded-lg border border-destructive/40 p-8 text-center">
            <p className="text-sm">Não foi possível carregar a fila editorial.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => void refetch()}
            >
              Tentar novamente
            </Button>
          </div>
        ) : questions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center">
            <p className="font-medium">Nenhum conteúdo cadastrado ainda.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Use “Nova questão” para iniciar o acervo da plataforma.
            </p>
            <div className="mt-4 flex justify-center">
              <QuestionForm />
            </div>
          </div>
        ) : visibleQuestions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center">
            <p className="font-medium">Nenhum item nesta seleção da fila.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => {
                setStatusFilter("all");
                setSubjectFilter(null);
              }}
            >
              Limpar filtros e ver a fila completa
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleQuestions.map((question) => (
              <article
                key={question.id}
                className="rounded-lg border border-border bg-card p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setStatusFilter(
                          statusFilter === question.editorial_status
                            ? "all"
                            : question.editorial_status,
                        )
                      }
                      aria-label={`Filtrar a fila por ${STATUS_LABELS[question.editorial_status] ?? question.editorial_status}`}
                      className="cursor-pointer rounded-full transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Badge variant="outline">
                        {STATUS_LABELS[question.editorial_status] ?? question.editorial_status}
                      </Badge>
                    </button>
                    <span className="text-xs text-muted-foreground">
                      {question.origin_type} · {question.rights}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      {question.edital_code} ·
                      <button
                        type="button"
                        onClick={() =>
                          setSubjectFilter(
                            subjectFilter === question.subject ? null : question.subject,
                          )
                        }
                        aria-label={`Filtrar a fila editorial por ${question.subject}`}
                        className="cursor-pointer rounded-md px-1.5 py-0.5 underline-offset-2 transition-colors hover:bg-muted/60 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {question.subject}
                      </button>
                    </span>
                  </div>
                  <span className="font-tabular text-xs text-muted-foreground">
                    {new Date(question.created_at).toLocaleDateString("pt-BR")}
                  </span>
                </div>
                <h3 className="mt-3 font-medium leading-relaxed">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expandedId === question.id ? null : question.id)}
                    aria-expanded={expandedId === question.id}
                    aria-label={`${expandedId === question.id ? "Fechar" : "Abrir"} fonte e direitos desta questão`}
                    className="group flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span>{question.prompt}</span>
                    <ChevronRight
                      className={`mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:text-primary ${expandedId === question.id ? "rotate-90" : ""}`}
                    />
                  </button>
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {question.topic || "Sem tópico específico"} · {question.board}
                </p>
                <details
                  className="mt-3 text-sm"
                  open={expandedId === question.id}
                  onToggle={(event) => setExpandedId(event.currentTarget.open ? question.id : null)}
                >
                  <summary className="cursor-pointer rounded-md px-1.5 py-1 text-primary transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    Ver fonte e direitos
                  </summary>
                  <dl className="mt-2 grid gap-2 rounded-md bg-muted/40 p-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-muted-foreground">Fonte</dt>
                      <dd className="break-words">{question.source}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">URL</dt>
                      <dd className="break-all">
                        {question.source_url && /^https?:\/\//i.test(question.source_url) ? (
                          <a
                            href={question.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Abrir a fonte desta questão em nova aba"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md text-primary underline-offset-2 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            {question.source_url}
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        ) : (
                          question.source_url || "Não informada"
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Evidência de direitos</dt>
                      <dd className="break-words">{question.rights_evidence || "Pendente"}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Licença</dt>
                      <dd>{question.license_name || "Não aplicável / não informada"}</dd>
                    </div>
                  </dl>
                </details>
                <div className="mt-4 flex flex-wrap gap-2">
                  {question.editorial_status === "draft" && (
                    <Button
                      size="sm"
                      disabled={mutation.isPending}
                      onClick={() => mutation.mutate({ id: question.id, nextStatus: "in_review" })}
                    >
                      Enviar para revisão
                    </Button>
                  )}
                  {question.editorial_status === "in_review" && (
                    <>
                      <Button
                        size="sm"
                        disabled={mutation.isPending}
                        onClick={() =>
                          mutation.mutate({ id: question.id, nextStatus: "published" })
                        }
                      >
                        Publicar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={mutation.isPending}
                        onClick={() => mutation.mutate({ id: question.id, nextStatus: "rejected" })}
                      >
                        Rejeitar
                      </Button>
                    </>
                  )}
                  {question.editorial_status === "rejected" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={mutation.isPending}
                      onClick={() =>
                        mutation.mutate({ id: question.id, nextStatus: "draft" as never })
                      }
                    >
                      Reabrir rascunho
                    </Button>
                  )}
                  {question.editorial_status === "published" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={mutation.isPending}
                      onClick={() => mutation.mutate({ id: question.id, nextStatus: "retired" })}
                    >
                      Retirar do catálogo
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
