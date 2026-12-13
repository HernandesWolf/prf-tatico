import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

export function EditorialConsole() {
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
          <div key={status} className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{STATUS_LABELS[status]}</p>
            <p className="font-tabular mt-1 text-2xl font-semibold">
              {questions.filter((question) => question.editorial_status === status).length}
            </p>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Fila de conteúdo</h2>
            <p className="text-xs text-muted-foreground">
              Até 100 registros mais recentes do catálogo institucional.
            </p>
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
          </div>
        ) : (
          <div className="space-y-3">
            {questions.map((question) => (
              <article
                key={question.id}
                className="rounded-lg border border-border bg-card p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">
                      {STATUS_LABELS[question.editorial_status] ?? question.editorial_status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {question.origin_type} · {question.rights}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {question.edital_code} · {question.subject}
                    </span>
                  </div>
                  <span className="font-tabular text-xs text-muted-foreground">
                    {new Date(question.created_at).toLocaleDateString("pt-BR")}
                  </span>
                </div>
                <h3 className="mt-3 font-medium leading-relaxed">{question.prompt}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {question.topic || "Sem tópico específico"} · {question.board}
                </p>
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer text-primary">Ver fonte e direitos</summary>
                  <dl className="mt-2 grid gap-2 rounded-md bg-muted/40 p-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-muted-foreground">Fonte</dt>
                      <dd className="break-words">{question.source}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">URL</dt>
                      <dd className="break-all">{question.source_url || "Não informada"}</dd>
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
