import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link, useSearch } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  RotateCcw,
  SlidersHorizontal,
  Star,
} from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { revealQuestionAnswer, submitAnswer, toggleFavorite } from "@/lib/pedagogy.functions";
import {
  pedagogyMetricsQueryOptions,
  questionActivityQueryOptions,
  questionCatalogPageQueryOptions,
} from "@/lib/pedagogy-queries";
import type { PracticeQuestionCatalogItem } from "@/lib/pedagogy.functions";
import { CardForm } from "./StudyForms";
import { StudyHeader, StudySelect, EmptyStudy, formatStudyDate } from "./StudyShared";
import { PrintButton } from "@/components/PrintButton";
import { cn } from "@/lib/utils";

export function QuestionsStudy() {
  const client = useQueryClient();
  const favoriteFn = useServerFn(toggleFavorite);
  const { disciplina, topico, historico } = useSearch({ from: "/_authenticated/questoes" });
  const [search, setSearch] = useState(topico ?? "");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [subject, setSubject] = useState(disciplina ?? "all");
  const [cycle, setCycle] = useState("all");
  const [status, setStatus] = useState<"all" | "new" | "wrong" | "favorite">(historico ?? "all");
  // Links vindos de outras abas filtram sem remontar a página.
  useEffect(() => {
    if (disciplina) setSubject(disciplina);
  }, [disciplina]);
  useEffect(() => {
    if (historico) setStatus(historico);
  }, [historico]);
  useEffect(() => {
    if (topico) setSearch(topico);
  }, [topico]);
  const [difficulty, setDifficulty] = useState("all");
  const [board, setBoard] = useState("all");
  const [type, setType] = useState("all");
  const [year, setYear] = useState("all");
  const [selectedId, setSelectedId] = useState("");
  const [page, setPage] = useState(0);
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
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
      <StudyHeader title="Questões" active="/questoes" mobileNavOpen={filtersOpen}>
        <PrintButton label="Imprimir caderno / PDF" />
      </StudyHeader>
      <div className="flex flex-col gap-5">
        <div
          id="question-filters"
          className={cn("order-3 space-y-4 md:order-1", filtersOpen ? "block" : "hidden md:block")}
        >
          <ClickableMetrics
            onShowAll={() => setStatus("all")}
            onStrengthen={() => setStatus("wrong")}
          />
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-muted-foreground" htmlFor="question-search">
            Buscar uma questão ou matéria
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
          <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-tabular text-sm text-muted-foreground">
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
        </div>
        <div className="order-1 md:order-2">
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
          title={
            subject !== "all"
              ? `Acervo de ${subject} em construção`
              : "Nenhuma questão com esses filtros — ainda"
          }
          detail={
            subject !== "all"
              ? "Estamos construindo esse acervo lote a lote, com validação editorial antes de publicar. Enquanto ele cresce, avance pelo edital da disciplina ou pratique outra frente: cada questão respondida é um passo a mais."
              : "Ajuste um filtro ou limpe todos para voltar ao acervo completo e seguir avançando."
          }
        >
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={clear}>Ver todas as questões</Button>
            {subject !== "all" && (
              <>
                <Button asChild variant="secondary">
                  <Link
                    to="/edital"
                    search={{ disciplina: subject }}
                    aria-label={`Ver ${subject} em O que cai na prova`}
                  >
                    Ver no edital <ArrowRight />
                  </Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link
                    to="/biblioteca"
                    search={{ aba: "legislacao" }}
                    aria-label="Abrir a legislação na Biblioteca"
                  >
                    Legislação na Biblioteca <ArrowRight />
                  </Link>
                </Button>
              </>
            )}
          </div>
        </EmptyStudy>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
          <aside className={cn("order-2 space-y-1", filtersOpen ? "block" : "hidden md:block")}>
            <div className="divide-y divide-border">
              {items.map((q, i) => (
                <Button
                  key={q.id}
                  variant="ghost"
                  onClick={() => setSelectedId(q.id)}
                  aria-current={q.id === selected.id ? "true" : undefined}
                  aria-label={`Abrir a questão ${currentPage * 8 + i + 1}, de ${q.subject}`}
                  className={cn(
                    "group h-auto min-h-20 w-full cursor-pointer justify-start whitespace-normal rounded-none px-3 py-3 text-left hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary",
                    q.id === selected.id && "border-l-2 border-primary bg-secondary",
                  )}
                >
                  <span className="font-tabular shrink-0 text-sm text-primary">
                    {String(currentPage * 8 + i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-muted-foreground">{q.subject}</span>
                    <span className="mt-1 line-clamp-2 text-base leading-snug">{q.topic || q.prompt}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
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
              <span className="font-tabular text-sm">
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
          <div className="order-1 min-w-0">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-sm">
                <FilterChip
                  label={selected.board}
                  ariaLabel={`Filtrar questões da banca ${selected.board}`}
                  active={board === selected.board}
                  onClick={() => setBoard(board === selected.board ? "all" : selected.board)}
                />
                {selected.exam_year ? (
                  <FilterChip
                    label={String(selected.exam_year)}
                    ariaLabel={`Filtrar questões do ano ${selected.exam_year}`}
                    active={year === String(selected.exam_year)}
                    onClick={() =>
                      setYear(
                        year === String(selected.exam_year) ? "all" : String(selected.exam_year),
                      )
                    }
                  />
                ) : (
                  <span className="px-1 text-muted-foreground">Autoral</span>
                )}
                <FilterChip
                  label={selected.edital_code}
                  ariaLabel={`Filtrar questões do ciclo ${selected.edital_code}`}
                  active={cycle === selected.edital_code}
                  onClick={() =>
                    setCycle(cycle === selected.edital_code ? "all" : selected.edital_code)
                  }
                />
                <span className="basis-full" />
                <FilterChip
                  label={selected.subject}
                  ariaLabel={`Filtrar questões de ${selected.subject}`}
                  active={subject === selected.subject}
                  onClick={() =>
                    setSubject(subject === selected.subject ? "all" : selected.subject)
                  }
                />
                <span className="text-muted-foreground">/ {selected.topic || "Tema geral"}</span>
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
        <Button
          type="button"
          variant="outline"
          aria-expanded={filtersOpen}
          aria-controls="question-filters study-navigation"
          onClick={() => setFiltersOpen((open) => !open)}
          className="order-2 h-12 w-full justify-center gap-2 text-base font-semibold md:hidden"
        >
          <SlidersHorizontal className="h-5 w-5" />
          {filtersOpen ? "Fechar filtros" : "Filtrar"}
        </Button>
      </div>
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
      <div className="rounded-lg border border-border bg-card p-4 sm:p-7">
        <div className="mb-5 flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          <span className="font-tabular">
            {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
          </span>
        </div>
        <p className="whitespace-pre-wrap break-normal hyphens-none text-lg leading-relaxed [overflow-wrap:break-word]">{q.prompt}</p>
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
                "flex min-h-14 cursor-pointer items-center gap-3 rounded-md border border-border p-3 text-base leading-relaxed transition-colors hover:border-primary/50 hover:bg-muted/40 focus-within:ring-2 focus-within:ring-primary",
                selection === String(i) && "border-primary bg-primary/10",
                result !== null && answerKey?.correct_index === i && "border-success text-success",
              )}
            >
              <RadioGroupItem id={`answer-${q.id}-${i}`} value={String(i)} />
              <span className="break-normal hyphens-none [overflow-wrap:break-word]">
                {q.question_type === "multipla_escolha" ? `${String.fromCharCode(65 + i)}. ` : ""}
                {option}
              </span>
            </Label>
          ))}
        </RadioGroup>
        {result === null ? (
          <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-end sm:justify-between">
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
            <Button className="h-12 w-full text-base font-semibold sm:w-auto" onClick={answer} disabled={selection === "" || busy}>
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
            <p className="whitespace-pre-wrap break-normal hyphens-none text-sm leading-relaxed text-muted-foreground [overflow-wrap:break-word]">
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
        <p className="mt-6 break-normal hyphens-none border-t border-border pt-3 text-sm leading-relaxed text-muted-foreground [overflow-wrap:break-word]">
          Fonte: {q.source} ·{" "}
          {q.rights === "propria"
            ? "Questão própria"
            : q.rights === "licenciada"
              ? "Licenciada"
              : "Uso público autorizado"}
        </p>
      </div>
      <div>
        <h3 className="text-base font-semibold">Histórico desta questão</h3>
        {!attempts.length ? (
          <p className="mt-2 text-sm text-muted-foreground">Ainda sem respostas registradas.</p>
        ) : (
          <div className="mt-2 divide-y divide-border text-sm">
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

function FilterChip({
  label,
  ariaLabel,
  active,
  onClick,
}: {
  label: string;
  ariaLabel: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={`${ariaLabel} (toque de novo para limpar o filtro)`}
      className={cn(
        "cursor-pointer rounded-full border px-2 py-0.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        active
          ? "border-primary bg-primary/15 text-primary"
          : "border-border text-muted-foreground hover:border-primary/60 hover:text-primary",
      )}
    >
      {label}
    </button>
  );
}

/**
 * Métricas do banco como ação: cada número leva ao próximo passo.
 * Local a esta tela (StudyShared fica intocado) reusando a mesma query.
 */
function ClickableMetrics({
  onShowAll,
  onStrengthen,
}: {
  onShowAll: () => void;
  onStrengthen: () => void;
}) {
  const { data: m, isPending, isError, refetch } = useQuery(pedagogyMetricsQueryOptions());
  if (isPending) {
    return (
      <div className="border-b border-border py-5">
        <p className="text-xs text-muted-foreground" role="status">
          Carregando indicadores…
        </p>
      </div>
    );
  }
  if (isError || !m) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-5 text-xs text-muted-foreground">
        <span>
          Indicadores temporariamente indisponíveis. O banco de questões continua disponível.
        </span>
        <Button type="button" variant="ghost" size="sm" onClick={() => void refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  }
  const cellClass =
    "group block cursor-pointer rounded-lg border-l-2 border-primary/30 px-4 py-2 text-left text-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
  return (
    <div className="grid grid-cols-2 gap-2 border-b border-border py-4 sm:grid-cols-4">
      <button
        type="button"
        onClick={onShowAll}
        aria-label="Ver todas as questões do banco, sem filtro de histórico"
        className={cellClass}
      >
        <span className="font-tabular block text-2xl font-semibold">{m.answered}</span>
        <span className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          Respondidas
          <ChevronRight className="h-3 w-3 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
        </span>
        <span className="text-sm font-medium text-primary">Ver o banco inteiro</span>
      </button>
      <button
        type="button"
        onClick={onStrengthen}
        aria-label="Filtrar as questões para fortalecer e transformar em acerto"
        className={cellClass}
      >
        <span className="font-tabular block text-2xl font-semibold">
          {m.accuracy === null ? "—" : `${m.accuracy}%`}
        </span>
        <span className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          Acertos
          <ChevronRight className="h-3 w-3 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
        </span>
        <span className="text-sm font-medium text-primary">Fortalecer no banco</span>
      </button>
      <Link to="/erros" aria-label="Abrir o Caderno de Erros para revisar" className={cellClass}>
        <span className="font-tabular block text-2xl font-semibold">{m.openErrors}</span>
        <span className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          Para revisar
          <ArrowRight className="h-3 w-3 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
        </span>
        <span className="text-sm font-medium text-primary">Abrir caderno de erros</span>
      </Link>
      <Link to="/revisoes" aria-label="Abrir as revisões pendentes" className={cellClass}>
        <span className="font-tabular block text-2xl font-semibold">{m.dueCards}</span>
        <span className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          Revisões pendentes
          <ArrowRight className="h-3 w-3 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
        </span>
        <span className="text-sm font-medium text-primary">Revisar agora</span>
      </Link>
    </div>
  );
}
