import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useSearch } from "@tanstack/react-router";
import { Check, ChevronLeft, ChevronRight, Clock, Star, RotateCcw } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { revealQuestionAnswer, submitAnswer, toggleFavorite } from "@/lib/pedagogy.functions";
import {
  questionActivityQueryOptions,
  questionCatalogPageQueryOptions,
} from "@/lib/pedagogy-queries";
import type { PracticeQuestionCatalogItem } from "@/lib/pedagogy.functions";
import { CardForm } from "./StudyForms";
import { StudyHeader, StudyMetrics, StudySelect, EmptyStudy, formatStudyDate } from "./StudyShared";
import { PrintButton } from "@/components/PrintButton";
import { cn } from "@/lib/utils";

export function QuestionsStudy() {
  const client = useQueryClient();
  const favoriteFn = useServerFn(toggleFavorite);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const { disciplina } = useSearch({ from: "/_authenticated/questoes" });
  const [subject, setSubject] = useState(disciplina ?? "all");
  const [cycle, setCycle] = useState("all");
  const [status, setStatus] = useState<"all" | "new" | "wrong" | "favorite">("all");
  const [difficulty, setDifficulty] = useState("all");
  const [board, setBoard] = useState("all");
  const [type, setType] = useState("all");
  const [year, setYear] = useState("all");
  const [selectedId, setSelectedId] = useState("");
  const [page, setPage] = useState(0);
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(
    () => setPage(0),
    [debouncedSearch, subject, cycle, status, difficulty, board, type, year],
  );
  const filters = {
    page,
    pageSize: 8,
    search: debouncedSearch || undefined,
    subject: subject === "all" ? undefined : subject,
    editalCode: cycle === "all" ? undefined : cycle,
    status,
    difficulty: difficulty === "all" ? undefined : difficulty,
    board: board === "all" ? undefined : board,
    questionType: type === "all" ? undefined : type,
    examYear: year === "all" ? undefined : Number(year),
  };
  const catalog = useQuery(questionCatalogPageQueryOptions(filters));
  const items = catalog.data?.items ?? [];
  const currentPage = catalog.data?.page ?? page;
  const total = catalog.data?.total ?? 0;
  const selected = items.find((q) => q.id === selectedId) ?? items[0];
  const activity = useQuery(questionActivityQueryOptions(selected?.id ?? ""));
  const isFavorite = activity.data?.isFavorite ?? false;
  const facets = catalog.data?.facets;
  async function favorite() {
    if (!selected) return;
    setFavoriteBusy(true);
    try {
      await favoriteFn({ data: { id: selected.id, kind: "question", value: !isFavorite } });
      await Promise.all([
        client.invalidateQueries({ queryKey: ["question-activity", selected.id] }),
        client.invalidateQueries({ queryKey: ["question-catalog-page"] }),
      ]);
      toast.success(
        isFavorite ? "Questão removida dos favoritos." : "Questão adicionada aos favoritos.",
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível atualizar o favorito.");
    } finally {
      setFavoriteBusy(false);
    }
  }
  function clear() {
    setSearch("");
    setSubject("all");
    setCycle("all");
    setStatus("all");
    setDifficulty("all");
    setBoard("all");
    setType("all");
    setYear("all");
  }
  const subjectOptions = [
    { value: "all", label: "Todas" },
    ...(facets?.subjects ?? []).map((v) => ({ value: v, label: v })),
  ];
  const cycleOptions = [
    { value: "all", label: "Todos os ciclos" },
    ...(facets?.editalCodes ?? []).map((v) => ({ value: v, label: v })),
  ];
  const boardOptions = [
    { value: "all", label: "Todas" },
    ...(facets?.boards ?? []).map((v) => ({ value: v, label: v })),
  ];
  const yearOptions = [
    { value: "all", label: "Todos" },
    ...(facets?.years ?? []).map((v) => ({ value: String(v), label: String(v) })),
  ];
  return (
    <div className="space-y-5">
      <StudyHeader title="Banco de Questões" active="/questoes">
        <PrintButton label="Imprimir caderno / PDF" />
      </StudyHeader>
      <StudyMetrics />
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground" htmlFor="question-search">
            Buscar enunciado, tema ou tag
          </label>
          <Input id="question-search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <StudySelect
          label="Disciplina"
          value={subject}
          onChange={setSubject}
          options={subjectOptions}
        />
        <StudySelect
          label="Referência / Ciclo"
          value={cycle}
          onChange={setCycle}
          options={cycleOptions}
        />
        <StudySelect
          label="Histórico"
          value={status}
          onChange={(v) => setStatus(v as typeof status)}
          options={[
            { value: "all", label: "Todas as questões" },
            { value: "new", label: "Não respondidas" },
            { value: "wrong", label: "Já errei" },
            { value: "favorite", label: "Favoritas" },
          ]}
        />
        <StudySelect
          label="Dificuldade"
          value={difficulty}
          onChange={setDifficulty}
          options={[
            { value: "all", label: "Todas" },
            { value: "facil", label: "Fácil" },
            { value: "media", label: "Média" },
            { value: "dificil", label: "Difícil" },
          ]}
        />
        <StudySelect
          label="Banca / Autoria"
          value={board}
          onChange={setBoard}
          options={boardOptions}
        />
        <StudySelect
          label="Tipo"
          value={type}
          onChange={setType}
          options={[
            { value: "all", label: "Todos" },
            { value: "certo_errado", label: "Certo ou errado" },
            { value: "multipla_escolha", label: "Múltipla escolha" },
          ]}
        />
        <StudySelect label="Ano" value={year} onChange={setYear} options={yearOptions} />
      </section>
      <div className="flex items-center justify-between">
        <span className="font-tabular text-xs text-muted-foreground">
          {catalog.isPending
            ? "Carregando catálogo…"
            : catalog.isError
              ? "Falha ao carregar"
              : `${total} questões`}
        </span>
        <Button variant="ghost" size="sm" onClick={clear}>
          <RotateCcw />
          Limpar filtros
        </Button>
      </div>
      {catalog.isError ? (
        <EmptyStudy
          title="Não foi possível carregar o catálogo"
          detail="Verifique sua conexão e tente novamente."
        >
          <Button onClick={() => void catalog.refetch()}>Tentar novamente</Button>
        </EmptyStudy>
      ) : catalog.isPending ? (
        <div className="min-h-64 animate-pulse rounded-lg border border-border bg-muted/30" />
      ) : !selected ? (
        <EmptyStudy
          title={total ? "Nenhuma questão encontrada" : "Acervo em preparação"}
          detail={
            total
              ? "Nenhuma questão corresponde aos filtros selecionados."
              : "O catálogo institucional ainda não possui questões publicadas para os filtros selecionados. Novos conteúdos serão disponibilizados após validação editorial."
          }
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="space-y-1">
            <div className="divide-y divide-border">
              {items.map((q, i) => (
                <Button
                  key={q.id}
                  variant="ghost"
                  onClick={() => setSelectedId(q.id)}
                  className={cn(
                    "h-auto min-h-20 w-full justify-start whitespace-normal rounded-none px-3 py-3 text-left",
                    q.id === selected.id && "border-l-2 border-primary bg-secondary",
                  )}
                >
                  <span className="font-tabular shrink-0 text-xs text-primary">
                    {String(currentPage * 8 + i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs text-muted-foreground">{q.subject}</span>
                    <span className="mt-1 line-clamp-2 text-sm">{q.topic || q.prompt}</span>
                  </span>
                </Button>
              ))}
            </div>
            <div className="flex items-center justify-between pt-3">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Página anterior"
                onClick={() => setPage(Math.max(0, currentPage - 1))}
                disabled={currentPage === 0}
              >
                <ChevronLeft />
              </Button>
              <span className="font-tabular text-xs">
                {currentPage + 1} / {Math.max(1, Math.ceil(total / 8))}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Próxima página"
                onClick={() => setPage(currentPage + 1)}
                disabled={(currentPage + 1) * 8 >= total}
              >
                <ChevronRight />
              </Button>
            </div>
          </aside>
          <div className="min-w-0">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="text-xs text-muted-foreground">
                {selected.board} · {selected.exam_year ?? "Autoral"} · {selected.edital_code}
                <p className="mt-1 text-primary">
                  {selected.subject} / {selected.topic || "Tema geral"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Favoritar questão"
                aria-pressed={isFavorite}
                title="Favoritar questão"
                onClick={favorite}
                disabled={favoriteBusy || activity.isPending}
              >
                <Star className={isFavorite ? "fill-primary text-primary" : ""} />
              </Button>
            </div>
            {activity.isError ? (
              <p className="text-sm text-destructive">
                Não foi possível carregar o histórico desta questão.
              </p>
            ) : (
              <QuestionSolver
                key={selected.id}
                question={selected}
                attempts={activity.data?.attempts ?? []}
                onActivityChanged={() =>
                  void client.invalidateQueries({ queryKey: ["question-activity", selected.id] })
                }
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function QuestionSolver({
  question: q,
  attempts,
  onActivityChanged,
}: {
  question: PracticeQuestionCatalogItem;
  attempts: Array<{
    id: string;
    created_at: string;
    is_correct: boolean;
    duration_seconds: number;
    confidence: number | null;
  }>;
  onActivityChanged: () => void;
}) {
  const run = useServerFn(submitAnswer);
  const reveal = useServerFn(revealQuestionAnswer);
  const [selection, setSelection] = useState("");
  const [confidence, setConfidence] = useState("none");
  const [result, setResult] = useState<boolean | null>(null);
  const [answerKey, setAnswerKey] = useState<{ correct_index: number; explanation: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [attemptId, setAttemptId] = useState(() => crypto.randomUUID());
  const [start, setStart] = useState(() => Date.now());
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (result !== null) return;
    const timer = setInterval(
      () => setElapsed(Math.min(86400, Math.floor((Date.now() - start) / 1000))),
      1000,
    );
    return () => clearInterval(timer);
  }, [start, result]);
  async function answer() {
    if (selection === "") return;
    setBusy(true);
    try {
      const response = await run({
        data: {
          question_id: q.id,
          selected_index: Number(selection),
          duration_seconds: Math.min(86400, Math.floor((Date.now() - start) / 1000)),
          confidence: confidence === "none" ? null : Number(confidence),
          attempt_id: attemptId,
        },
      });
      const parsed = z.object({ is_correct: z.boolean() }).safeParse(response);
      if (!parsed.success) throw new Error("Não foi possível confirmar o resultado.");
      const key = await reveal({ data: { question_id: q.id, attempt_id: attemptId } });
      setAnswerKey(key);
      setResult(parsed.data.is_correct);
      onActivityChanged();
      toast.success("Resposta registrada.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível registrar a resposta.");
    } finally {
      setBusy(false);
    }
  }
  function retry() {
    setSelection("");
    setResult(null);
    setAnswerKey(null);
    setAttemptId(crypto.randomUUID());
    setStart(Date.now());
    setElapsed(0);
  }
  return (
    <section className="space-y-5">
      <div className="rounded-lg border border-border bg-card p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          <span className="font-tabular">
            {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
          </span>
        </div>
        <p className="whitespace-pre-wrap break-words text-lg leading-relaxed">{q.prompt}</p>
        <RadioGroup
          className="mt-6 gap-3"
          value={selection}
          onValueChange={setSelection}
          disabled={busy || result !== null}
          aria-label="Sua resposta"
        >
          {q.options.map((option, i) => (
            <Label
              key={i}
              htmlFor={`answer-${q.id}-${i}`}
              className={cn(
                "flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-border p-3 text-sm",
                selection === String(i) && "border-primary bg-primary/10",
                result !== null && answerKey?.correct_index === i && "border-success text-success",
              )}
            >
              <RadioGroupItem id={`answer-${q.id}-${i}`} value={String(i)} />
              <span className="break-words">
                {q.question_type === "multipla_escolha" ? `${String.fromCharCode(65 + i)}. ` : ""}
                {option}
              </span>
            </Label>
          ))}
        </RadioGroup>
        {result === null ? (
          <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
            <StudySelect
              label="Confiança (opcional)"
              value={confidence}
              onChange={setConfidence}
              options={[
                { value: "none", label: "Não informar" },
                { value: "1", label: "Baixa" },
                { value: "2", label: "Média" },
                { value: "3", label: "Alta" },
              ]}
            />
            <Button onClick={answer} disabled={selection === "" || busy}>
              <Check />
              {busy ? "Registrando…" : "Confirmar resposta"}
            </Button>
          </div>
        ) : (
          <div className="mt-6 space-y-4 border-t border-border pt-5" aria-live="polite">
            <h2
              className={cn("text-xl font-semibold", result ? "text-success" : "text-destructive")}
            >
              {result ? "Resposta correta" : "Resposta incorreta"}
            </h2>
            <p className="font-medium">
              Gabarito: {answerKey ? q.options[answerKey.correct_index] : "—"}
            </p>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
              {answerKey?.explanation ?? "Explicação indisponível."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={retry}>
                <RotateCcw />
                Responder novamente
              </Button>
              <CardForm question={answerKey ? { ...q, ...answerKey } : q} />
            </div>
          </div>
        )}
        <p className="mt-6 break-words border-t border-border pt-3 text-xs text-muted-foreground">
          Fonte: {q.source} ·{" "}
          {q.rights === "propria"
            ? "Questão própria"
            : q.rights === "licenciada"
              ? "Licenciada"
              : "Uso público autorizado"}
        </p>
      </div>
      <div>
        <h3 className="text-sm font-semibold">Histórico desta questão</h3>
        {!attempts.length ? (
          <p className="mt-2 text-xs text-muted-foreground">Ainda sem respostas registradas.</p>
        ) : (
          <div className="mt-2 divide-y divide-border">
            {attempts.map((a) => (
              <div key={a.id} className="flex flex-wrap justify-between gap-2 py-3 text-xs">
                <span>{formatStudyDate(a.created_at)}</span>
                <span className={a.is_correct ? "text-success" : "text-destructive"}>
                  {a.is_correct ? "Acerto" : "Erro"} · {a.duration_seconds}s ·{" "}
                  {a.confidence ? `Confiança ${a.confidence}/3` : "Sem confiança informada"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
