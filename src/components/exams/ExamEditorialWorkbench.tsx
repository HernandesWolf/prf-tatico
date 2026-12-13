import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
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
import { examEditorialOverviewQueryOptions } from "@/lib/exam-editorial-queries";
import { parseAnswerKeyText } from "@/lib/exam-editorial";
import {
  draftAnswerKeyVersion,
  loadAnswerKeyVersionItems,
  publishAnswerKeyVersion,
} from "@/lib/exam-editorial.functions";

const documentKindLabel: Record<string, string> = {
  answer_key_final: "Gabarito definitivo",
  answer_key_rectified: "Gabarito retificado",
};

function statusLabel(version: {
  key_status: string;
  is_current: boolean;
  reviewed_at: string | null;
}) {
  if (!version.reviewed_at) return "Rascunho";
  if (version.is_current) return "Vigente";
  if (version.key_status === "rectified") return "Retificado · histórico";
  if (version.key_status === "final") return "Definitivo · histórico";
  return version.key_status;
}

export function ExamEditorialWorkbench() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(examEditorialOverviewQueryOptions());
  const loadItems = useServerFn(loadAnswerKeyVersionItems);
  const createDraft = useServerFn(draftAnswerKeyVersion);
  const publish = useServerFn(publishAnswerKeyVersion);

  const [sessionId, setSessionId] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [notes, setNotes] = useState("");
  const [reviewVersionId, setReviewVersionId] = useState<string | null>(null);
  const [reviewItems, setReviewItems] = useState<Array<{
    item_number: number;
    answer_value: string | null;
    item_status: string;
    correct_index: number | null;
    source_note: string | null;
    explanation: string | null;
  }> | null>(null);
  const [publishVersionId, setPublishVersionId] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId && data?.sessions[0]) setSessionId(data.sessions[0].id);
  }, [data, sessionId]);

  const session =
    data?.sessions.find((entry) => entry.id === sessionId) ?? data?.sessions[0] ?? null;
  const keyDocuments = useMemo(
    () =>
      data?.documents.filter(
        (document) =>
          document.exam_session_id === session?.id &&
          (document.document_kind === "answer_key_final" ||
            document.document_kind === "answer_key_rectified"),
      ) ?? [],
    [data, session?.id],
  );
  const selectedDocument =
    keyDocuments.find((document) => document.id === documentId) ?? keyDocuments[0] ?? null;
  const versions =
    data?.versions.filter((version) => version.exam_session_id === session?.id) ?? [];
  const versionToPublish = versions.find((version) => version.id === publishVersionId) ?? null;

  const draftMutation = useMutation({
    mutationFn: async () => {
      if (!session || !selectedDocument) throw new Error("Selecione uma fonte de gabarito.");
      return createDraft({
        data: {
          session_id: session.id,
          booklet_code: selectedDocument.booklet_code,
          items: parseAnswerKeyText(answerText),
          notes,
        },
      });
    },
    onSuccess: async (result) => {
      setAnswerText("");
      setNotes("");
      await queryClient.invalidateQueries({ queryKey: ["exam-editorial-overview"] });
      toast.success(
        `Rascunho v${result.version_number} criado com ${result.items} itens. Ainda não está publicado.`,
      );
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Não foi possível criar o rascunho."),
  });

  const publishMutation = useMutation({
    mutationFn: (versionId: string) => publish({ data: { version_id: versionId } }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["exam-editorial-overview"] });
      await queryClient.invalidateQueries({ queryKey: ["exam-sheet-overview"] });
      toast.success(`Versão publicada após revisão: ${result.items} itens.`);
      setPublishVersionId(null);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Não foi possível publicar o gabarito."),
  });

  async function inspectVersion(versionId: string) {
    setReviewVersionId(versionId);
    setReviewItems(null);
    try {
      const items = await loadItems({ data: { version_id: versionId } });
      setReviewItems(items);
    } catch (error) {
      setReviewVersionId(null);
      toast.error(error instanceof Error ? error.message : "Não foi possível carregar os itens.");
    }
  }

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border p-6 text-sm text-muted-foreground">
        Carregando catálogo de provas e gabaritos…
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="rounded-lg border border-destructive/40 p-6">
        <p className="text-sm">Não foi possível carregar o catálogo editorial de provas.</p>
        <Button className="mt-3" size="sm" variant="outline" onClick={() => void refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <section className="space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6">
      <header>
        <p className="font-tabular text-xs tracking-[0.16em] text-primary uppercase">
          Provas históricas
        </p>
        <h2 className="mt-1 text-xl font-semibold">Revisão e publicação de gabaritos</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Transcreva o gabarito a partir do documento oficial, confira os itens e só então publique
          a versão vigente. O sistema registra a referência; não baixa nem hospeda o PDF.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Prova / sessão</span>
          <select
            value={session?.id ?? ""}
            onChange={(event) => {
              setSessionId(event.target.value);
              setDocumentId("");
              setReviewVersionId(null);
              setReviewItems(null);
            }}
            className="h-10 w-full cursor-pointer rounded-md border border-input bg-background px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {data.sessions.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.contest_code} {entry.exam_year} — {entry.contest_name} ({entry.phase})
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Documento-fonte do gabarito</span>
          <select
            value={selectedDocument?.id ?? ""}
            onChange={(event) => setDocumentId(event.target.value)}
            className="h-10 w-full cursor-pointer rounded-md border border-input bg-background px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            disabled={!keyDocuments.length}
          >
            {keyDocuments.map((document) => (
              <option key={document.id} value={document.id}>
                {document.title} · {document.booklet_code}
              </option>
            ))}
          </select>
        </label>
      </div>

      {selectedDocument ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/40 p-3 text-sm">
          <div className="min-w-0">
            <p className="font-medium">
              {documentKindLabel[selectedDocument.document_kind] ?? selectedDocument.document_kind}
            </p>
            <p className="text-xs text-muted-foreground">
              Direitos: {selectedDocument.rights_status} · Situação:{" "}
              {selectedDocument.publication_status}
            </p>
            <p className="mt-1 break-all text-xs text-muted-foreground">
              {selectedDocument.rights_evidence}
            </p>
          </div>
          <a
            href={selectedDocument.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Abrir fonte oficial
          </a>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          Nenhum gabarito definitivo ou retificado foi importado para esta sessão.
        </div>
      )}

      <div className="space-y-3">
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Transcrição do gabarito</span>
          <textarea
            value={answerText}
            onChange={(event) => setAnswerText(event.target.value)}
            rows={7}
            disabled={!selectedDocument || draftMutation.isPending}
            placeholder={"1:C\n2:E\n3:X\n4:C"}
            className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm"
          />
          <span className="block text-xs text-muted-foreground">
            Use um item por linha no formato número:C, número:E ou número:X (anulado). Também aceita
            vírgulas e ponto e vírgula.
          </span>
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Notas editoriais (opcional)</span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={2}
            maxLength={2000}
            placeholder="Ex.: transcrito do PDF oficial; conferir itens anulados nas justificativas."
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </label>
        <Button
          type="button"
          disabled={!selectedDocument || !answerText.trim() || draftMutation.isPending}
          onClick={() => draftMutation.mutate()}
        >
          {draftMutation.isPending ? "Criando rascunho…" : "Criar rascunho do gabarito"}
        </Button>
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <div>
          <h3 className="font-semibold">Versões registradas</h3>
          <p className="text-xs text-muted-foreground">
            Versões revisadas são preservadas; retificações criam uma nova versão.
          </p>
        </div>
        {!versions.length ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            Nenhuma versão cadastrada para esta prova.
          </p>
        ) : (
          <div className="space-y-2">
            {versions.map((version) => (
              <article
                key={version.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
              >
                <button
                  type="button"
                  onClick={() => void inspectVersion(version.id)}
                  aria-label={`Conferir itens da versão ${version.booklet_code} v${version.version_number}`}
                  className="group -m-2 min-w-0 flex-1 cursor-pointer rounded-lg p-2 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm">
                      {version.booklet_code} · v{version.version_number}
                    </strong>
                    <Badge variant={version.is_current ? "default" : "outline"}>
                      {statusLabel(version)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {version.item_count} itens
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {version.source_document_title ?? "Fonte não identificada"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {version.reviewed_at
                      ? `Revisado em ${new Date(version.reviewed_at).toLocaleString("pt-BR")}`
                      : "Aguardando revisão editorial"}
                  </p>
                </button>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void inspectVersion(version.id)}
                  >
                    Conferir itens
                  </Button>
                  {!version.reviewed_at && (
                    <Button
                      size="sm"
                      disabled={publishMutation.isPending}
                      onClick={() => setPublishVersionId(version.id)}
                    >
                      Publicar versão
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {reviewVersionId && (
        <div className="space-y-2 rounded-lg border border-border p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">Conferência dos itens</h3>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setReviewVersionId(null);
                setReviewItems(null);
              }}
            >
              Fechar
            </Button>
          </div>
          {!reviewItems ? (
            <p className="text-sm text-muted-foreground">Carregando itens…</p>
          ) : (
            <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-4">
              {reviewItems.map((item) => (
                <div
                  key={item.item_number}
                  className="flex items-center justify-between rounded bg-muted/40 px-2 py-1.5 text-sm"
                >
                  <span className="font-tabular">{item.item_number}</span>
                  <span className="font-semibold">
                    {item.item_status === "annulled" ? "Anulado" : (item.answer_value ?? "—")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <AlertDialog
        open={Boolean(publishVersionId)}
        onOpenChange={(open) => {
          if (!open) setPublishVersionId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publicar este gabarito?</AlertDialogTitle>
            <AlertDialogDescription>
              {versionToPublish?.booklet_code} · versão {versionToPublish?.version_number}. Confirme
              somente depois de comparar todos os itens com o documento oficial e as retificações
              aplicáveis. A publicação torna esta versão vigente para novas correções.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction
              disabled={publishMutation.isPending}
              onClick={() => {
                if (publishVersionId) publishMutation.mutate(publishVersionId);
              }}
            >
              {publishMutation.isPending ? "Publicando…" : "Confirmar revisão e publicar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
