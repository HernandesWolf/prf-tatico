import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Pause, PenLine, Play, RotateCcw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { deleteEssay, loadEssays, saveEssay } from "@/lib/essay.functions";
import { ESSAY_RUBRIC, ESSAY_THEMES, essayStats, rubricTotal } from "@/lib/redacao";
import { formatClock } from "@/lib/simulado";
import { cn } from "@/lib/utils";

const DRAFT_KEY = "prf-tatico:redacao-rascunho";

export function RedacaoPage() {
  const queryClient = useQueryClient();
  const load = useServerFn(loadEssays);
  const save = useServerFn(saveEssay);
  const remove = useServerFn(deleteEssay);
  const { data: history = [], isError: historyError } = useQuery({
    queryKey: ["essays"],
    queryFn: () => load(),
    staleTime: 15_000,
  });

  const [themeId, setThemeId] = useState(ESSAY_THEMES[0]?.id ?? "");
  const [body, setBody] = useState("");
  const [rubric, setRubric] = useState<Record<string, number>>({});
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const startedAt = useRef<number | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const themesRef = useRef<HTMLDivElement>(null);

  function goToEditor() {
    editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const theme = ESSAY_THEMES.find((entry) => entry.id === themeId) ?? ESSAY_THEMES[0];
  const stats = useMemo(() => essayStats(body), [body]);
  const rubricScore = rubricTotal(rubric);

  useEffect(() => {
    try {
      const draft = window.localStorage.getItem(DRAFT_KEY);
      if (draft) {
        const parsed = JSON.parse(draft) as { themeId?: string; body?: string };
        if (parsed.themeId) setThemeId(parsed.themeId);
        if (parsed.body) setBody(parsed.body);
      }
    } catch {
      // rascunho indisponível: segue sem restaurar
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ themeId, body }));
    } catch {
      // armazenamento indisponível: rascunho fica só em memória
    }
  }, [themeId, body]);

  useEffect(() => {
    if (!running) return;
    startedAt.current = Date.now() - seconds * 1000;
    const timer = window.setInterval(() => {
      if (startedAt.current) {
        setSeconds(Math.floor((Date.now() - startedAt.current) / 1000));
      }
    }, 500);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const saveMutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          themeId: theme?.id ?? "treino-livre",
          themeTitle: theme?.title ?? "Tema livre",
          body,
          durationSeconds: seconds,
          rubric,
        },
      }),
    onSuccess: async () => {
      toast.success("Redação salva no seu histórico.");
      await queryClient.invalidateQueries({ queryKey: ["essays"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar."),
  });

  function reopen(entry: (typeof history)[number]) {
    setThemeId(entry.theme_id);
    setBody(entry.body);
    setRubric(entry.rubric);
    setSeconds(entry.duration_seconds);
    goToEditor();
  }

  const deleteMutation = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: async () => {
      toast.success("Redação excluída.");
      await queryClient.invalidateQueries({ queryKey: ["essays"] });
    },
    onError: () => toast.error("Não foi possível excluir."),
  });

  return (
    <div className="space-y-6">
      <header>
        <p className="font-tabular text-xs text-primary">PROVA DISCURSIVA · TREINO</p>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold">
          <PenLine className="h-7 w-7 text-primary" /> Redação
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Temas de treino autorais da plataforma, inspirados nas áreas da PRF — não são temas
          oficiais da Cebraspe. A prova discursiva e o padrão de resposta oficiais de 2021 estão
          referenciados na{" "}
          <Link
            to="/biblioteca"
            className="font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Biblioteca
          </Link>
          . A rubrica abaixo é autoavaliação de treino, não a grade oficial de correção.
        </p>
      </header>

      <div
        ref={themesRef}
        className="grid scroll-mt-4 gap-3 md:grid-cols-2 xl:grid-cols-3"
        role="group"
        aria-label="Temas de treino"
      >
        {ESSAY_THEMES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => {
              setThemeId(entry.id);
              goToEditor();
            }}
            aria-pressed={themeId === entry.id}
            aria-label={`Escrever sobre o tema ${entry.title}`}
            className={cn(
              "group cursor-pointer rounded-lg border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              themeId === entry.id
                ? "border-primary bg-primary/10"
                : "border-border hover:border-primary/60 hover:bg-muted/50",
            )}
          >
            <Badge variant="secondary">{entry.area}</Badge>
            <p className="mt-2 font-medium">{entry.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">{entry.prompt}</p>
            <p className="mt-3 flex items-center gap-1 text-xs font-medium text-primary">
              {themeId === entry.id ? "Tema no editor abaixo" : "Escrever sobre este tema"}
              <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </p>
          </button>
        ))}
      </div>

      <Card ref={editorRef} className="scroll-mt-4">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-base">{theme?.title}</CardTitle>
            <div className="flex items-center gap-2">
              <span className="font-tabular text-2xl font-semibold" aria-label="Cronômetro">
                {formatClock(seconds)}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setRunning((value) => !value)}
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? "Pausar" : "Iniciar"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setRunning(false);
                  setSeconds(0);
                }}
              >
                <RotateCcw className="h-4 w-4" /> Zerar
              </Button>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{theme?.prompt}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={16}
            placeholder="Escreva seu texto dissertativo aqui. O rascunho fica salvo neste navegador."
            aria-label="Texto da redação"
            className="leading-7"
          />
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
            <span>
              <strong className="text-foreground">{stats.words}</strong> palavras
            </span>
            <span>
              <strong className="text-foreground">{stats.paragraphs}</strong> parágrafos
            </span>
            <span>
              <strong className="text-foreground">{stats.typedLines}</strong> linhas digitadas
            </span>
            <span>
              ≈ <strong className="text-foreground">{stats.estimatedLines}</strong> linhas
              manuscritas estimadas (65 caracteres/linha)
            </span>
          </div>

          <div className="space-y-3 border-t border-border pt-4">
            <p className="text-sm font-medium">
              Autoavaliação por rubrica — {rubricScore.total}/{rubricScore.max}
            </p>
            {ESSAY_RUBRIC.map((criterion) => (
              <div key={criterion.id} className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{criterion.label}</p>
                  <p className="text-xs text-muted-foreground">{criterion.description}</p>
                </div>
                <div
                  className="flex gap-1"
                  role="group"
                  aria-label={`Nota para ${criterion.label}`}
                >
                  {[0, 1, 2, 3, 4, 5].map((value) => (
                    <Button
                      key={value}
                      type="button"
                      size="sm"
                      variant={(rubric[criterion.id] ?? 0) === value ? "default" : "outline"}
                      onClick={() =>
                        setRubric((current) => ({ ...current, [criterion.id]: value }))
                      }
                      aria-pressed={(rubric[criterion.id] ?? 0) === value}
                    >
                      {value}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <Button
            type="button"
            disabled={!body.trim() || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            <Save className="h-4 w-4" /> Salvar no histórico
          </Button>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Histórico</h2>
        {historyError ? (
          <p className="text-sm text-muted-foreground">
            Histórico indisponível agora. Se a migration de redações ainda não foi aplicada no
            banco, o salvamento passa a funcionar depois do deploy do banco.
          </p>
        ) : history.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma redação salva ainda.{" "}
            <button
              type="button"
              onClick={() =>
                themesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="cursor-pointer font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Escolher um tema para começar
            </button>
          </p>
        ) : (
          history.map((entry) => (
            <Card key={entry.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
                <button
                  type="button"
                  onClick={() => reopen(entry)}
                  aria-label={`Reabrir a redação ${entry.theme_title} no editor`}
                  className="group -m-2 min-w-0 flex-1 cursor-pointer rounded-lg p-2 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <p className="flex items-center gap-1 font-medium">
                    {entry.theme_title}
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(entry.created_at).toLocaleString("pt-BR")} · {entry.word_count}{" "}
                    palavras · {formatClock(entry.duration_seconds)} · rubrica{" "}
                    {rubricTotal(entry.rubric).total}/{rubricTotal(entry.rubric).max}
                  </p>
                </button>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => reopen(entry)}>
                    Reabrir
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(entry.id)}
                    aria-label={`Excluir redação ${entry.theme_title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </section>
    </div>
  );
}
