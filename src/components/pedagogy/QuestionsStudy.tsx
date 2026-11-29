import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, ChevronLeft, ChevronRight, Clock, Star, RotateCcw } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { submitAnswer, toggleFavorite } from "@/lib/pedagogy.functions";
import type { PedagogyData } from "@/lib/pedagogy-queries";
import { QuestionForm, CardForm } from "./StudyForms";
import {
  StudyHeader,
  StudyMetrics,
  StudySelect,
  EmptyStudy,
  useStudy,
  formatStudyDate,
} from "./StudyShared";
import { cn } from "@/lib/utils";
export function QuestionsStudy() {
  const { data, act } = useStudy();
  const favoriteFn = useServerFn(toggleFavorite);
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("all");
  const [cycle, setCycle] = useState("all");
  const [status, setStatus] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [board, setBoard] = useState("all");
  const [type, setType] = useState("all");
  const [year, setYear] = useState("all");
  const [selectedId, setSelectedId] = useState("");
  const [page, setPage] = useState(0);
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const favorites = new Set(data.favorites.map((f) => f.question_id));
  const answered = new Set(data.attempts.map((a) => a.question_id));
  const wrong = new Set(data.attempts.filter((a) => !a.is_correct).map((a) => a.question_id));
  const filtered = data.questions.filter(
    (q) =>
      (subject === "all" || q.subject === subject) &&
      (cycle === "all" || q.edital_code === cycle) &&
      (difficulty === "all" || q.difficulty === difficulty) &&
      (board === "all" || q.board === board) &&
      (type === "all" || q.question_type === type) &&
      (year === "all" || String(q.exam_year) === year) &&
      (status === "all" ||
        (status === "new" && !answered.has(q.id)) ||
        (status === "wrong" && wrong.has(q.id)) ||
        (status === "favorite" && favorites.has(q.id))) &&
      `${q.prompt} ${q.topic} ${q.tags.join(" ")}`.toLowerCase().includes(search.toLowerCase()),
  );
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / 8) - 1));
  const visible = filtered.slice(currentPage * 8, currentPage * 8 + 8);
  const selected = visible.find((q) => q.id === selectedId) ?? visible[0];
  useEffect(() => setPage(0), [search, subject, cycle, status, difficulty, board, type, year]);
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
  async function favorite() {
    if (!selected) return;
    setFavoriteBusy(true);
    await act(() =>
      favoriteFn({
        data: { id: selected.id, kind: "question", value: !favorites.has(selected.id) },
      }),
    );
    setFavoriteBusy(false);
  }
  return (
    <div className="space-y-5">
      <StudyHeader title="Banco de Questões" active="/questoes">
        <QuestionForm />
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
          options={[
            { value: "all", label: "Todas" },
            ...Array.from(new Set(data.questions.map((q) => q.subject))).map((v) => ({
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
            { value: "all", label: "Todos os ciclos" },
            ...data.references.map((r) => ({ value: r.code, label: r.code })),
          ]}
        />
        <StudySelect
          label="Histórico"
          value={status}
          onChange={setStatus}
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
          options={[
            { value: "all", label: "Todas" },
            ...Array.from(new Set(data.questions.map((q) => q.board))).map((v) => ({
              value: v,
              label: v,
            })),
          ]}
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
        <StudySelect
          label="Ano"
          value={year}
          onChange={setYear}
          options={[
            { value: "all", label: "Todos" },
            ...Array.from(
              new Set(data.questions.flatMap((q) => (q.exam_year === null ? [] : [q.exam_year]))),
            )
              .sort((a, b) => b - a)
              .map((v) => ({ value: String(v), label: String(v) })),
          ]}
        />
      </section>
      <div className="flex items-center justify-between">
        <span className="font-tabular text-xs text-muted-foreground">
          {filtered.length} questões
        </span>
        <Button variant="ghost" size="sm" onClick={clear}>
          <RotateCcw />
          Limpar filtros
        </Button>
      </div>
      {!selected ? (
        <EmptyStudy
          title={
            data.questions.length
              ? "Nenhuma questão encontrada"
              : "Seu banco está pronto para começar"
          }
          detail={
            data.questions.length
              ? "Nenhuma questão corresponde aos filtros selecionados."
              : "Nenhum acervo histórico autorizado foi carregado. Suas questões próprias ficam privadas na sua conta."
          }
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="space-y-1">
            <div className="divide-y divide-border">
              {visible.map((q, i) => (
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
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 0}
              >
                <ChevronLeft />
              </Button>
              <span className="font-tabular text-xs">
                {currentPage + 1} / {Math.ceil(filtered.length / 8)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Próxima página"
                onClick={() => setPage(currentPage + 1)}
                disabled={(currentPage + 1) * 8 >= filtered.length}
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
                aria-pressed={favorites.has(selected.id)}
                title="Favoritar questão"
                onClick={favorite}
                disabled={favoriteBusy}
              >
                <Star className={favorites.has(selected.id) ? "fill-primary text-primary" : ""} />
              </Button>
            </div>
            <QuestionSolver
              key={selected.id}
              question={selected}
              attempts={data.attempts.filter((a) => a.question_id === selected.id)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
function QuestionSolver({
  question: q,
  attempts,
}: {
  question: PedagogyData["questions"][number];
  attempts: PedagogyData["attempts"];
}) {
  const { act } = useStudy();
  const run = useServerFn(submitAnswer);
  const [selection, setSelection] = useState("");
  const [confidence, setConfidence] = useState("none");
  const [result, setResult] = useState<boolean | null>(null);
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
    const ok = await act(async () => {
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
      setResult(parsed.data.is_correct);
    });
    setBusy(false);
    if (ok) toast.success("Resposta registrada.");
  }
  function retry() {
    setSelection("");
    setResult(null);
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
                result !== null && i === q.correct_index && "border-success text-success",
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
            <p className="font-medium">Gabarito: {q.options[q.correct_index]}</p>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
              {q.explanation}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={retry}>
                <RotateCcw />
                Responder novamente
              </Button>
              <CardForm question={q} />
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
            {attempts.slice(0, 10).map((a) => (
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
