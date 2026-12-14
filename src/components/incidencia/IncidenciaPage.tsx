import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronRight, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSubjectWeights, OPEN_DATA_ATTRIBUTION, OPEN_DATA_URL } from "@/lib/library-catalog";
import { buildIncidenceMap } from "@/lib/incidence";
import { loadTopicCounts } from "@/lib/incidence.functions";
import { cn } from "@/lib/utils";

const pct = (value: number) =>
  `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export function IncidenciaPage() {
  const weights = useMemo(() => getSubjectWeights(), []);
  const counts = useQuery({
    queryKey: ["incidence-topic-counts"],
    queryFn: () => loadTopicCounts(),
    staleTime: 60_000,
  });
  const disciplines = useMemo(
    () => buildIncidenceMap(weights, counts.data ?? []),
    [weights, counts.data],
  );
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const selected =
    disciplines.find((entry) => entry.subject === selectedSubject) ?? disciplines[0];
  const maxExamItems = Math.max(1, ...disciplines.map((entry) => entry.examItems));
  const totalBank = disciplines.reduce((sum, entry) => sum + entry.bankQuestions, 0);

  return (
    <div className="space-y-6">
      <header>
        <p className="font-tabular text-xs text-primary">MAPA DE INCIDÊNCIA · ONDE FOCAR</p>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold">
          <Target className="h-7 w-7 text-primary" /> O que mais cai, tópico a tópico
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Duas fontes, sem número inventado: o peso de cada disciplina é o da{" "}
          <strong>prova PRF 2021</strong> (amostra de uma prova, acervo da plataforma); a
          ordem dos tópicos é a <strong>presença deles no banco publicado</strong> hoje
          {counts.isPending ? "" : ` (${totalBank} questões)`}. Conforme o banco cresce,
          o mapa fica mais fiel — e cada tópico leva direto ao treino.
        </p>
      </header>

      {counts.isError ? (
        <Card>
          <CardContent className="space-y-3 py-6 text-sm">
            <p>Não foi possível carregar a contagem do banco agora.</p>
            <Button onClick={() => void counts.refetch()}>Tentar novamente</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Disciplinas pelo peso na prova de 2021</CardTitle>
              <p className="text-xs text-muted-foreground">
                Toque numa disciplina para ver os tópicos dela ao lado.
              </p>
            </CardHeader>
            <CardContent className="space-y-1">
              {disciplines.map((entry) => (
                <button
                  key={entry.subject}
                  type="button"
                  onClick={() => setSelectedSubject(entry.subject)}
                  aria-pressed={selected?.subject === entry.subject}
                  aria-label={`Ver tópicos de ${entry.subject}`}
                  className={cn(
                    "group -mx-2 grid w-[calc(100%+1rem)] cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    selected?.subject === entry.subject && "bg-primary/10",
                  )}
                >
                  <span className="min-w-0">
                    <span className="flex flex-wrap gap-x-2">
                      <span className="font-medium">{entry.subject}</span>
                      <span className="text-xs text-muted-foreground">
                        Bloco {entry.block} · {entry.bankQuestions} no banco
                      </span>
                    </span>
                    <span className="mt-1 block h-2 rounded bg-muted" aria-hidden>
                      <span
                        className="block h-2 rounded bg-primary"
                        style={{ width: `${(entry.examItems / maxExamItems) * 100}%` }}
                      />
                    </span>
                  </span>
                  <span className="flex items-center gap-1 font-tabular text-right">
                    {entry.examItems}{" "}
                    <span className="text-xs text-muted-foreground">
                      itens ({pct(entry.examShare)})
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Tópicos de {selected?.subject ?? "—"} no banco
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Ordenados pela presença no banco publicado. Toque num tópico para treinar
                exatamente ele.
              </p>
            </CardHeader>
            <CardContent className="space-y-1">
              {counts.isPending ? (
                <div className="min-h-48 animate-pulse rounded-lg bg-muted/30" />
              ) : !selected || selected.topics.length === 0 ? (
                <div className="space-y-3 py-4 text-sm">
                  <p className="font-medium">Acervo desta disciplina em construção.</p>
                  <p className="text-muted-foreground">
                    Estamos publicando lote a lote, com validação editorial. Enquanto isso,
                    avance pelo edital da disciplina — cada tópico estudado é um passo a
                    mais na sua construção.
                  </p>
                  {selected && (
                    <Button asChild variant="secondary">
                      <Link
                        to="/edital"
                        search={{ disciplina: selected.subject }}
                        aria-label={`Ver ${selected.subject} no Edital Verticalizado`}
                      >
                        Ver no edital <ArrowRight />
                      </Link>
                    </Button>
                  )}
                </div>
              ) : (
                selected.topics.map((topic) => (
                  <Link
                    key={`${topic.subject}-${topic.topic}`}
                    to="/questoes"
                    search={{ disciplina: topic.subject, topico: topic.topic }}
                    aria-label={`Treinar o tópico ${topic.topic} de ${topic.subject}`}
                    className="group -mx-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span className="min-w-0">
                      <span className="flex flex-wrap gap-x-2">
                        <span className="font-medium">{topic.topic}</span>
                        <span className="text-xs text-muted-foreground">
                          {topic.presenceLabel}
                        </span>
                      </span>
                      <span className="mt-1 block h-2 rounded bg-muted" aria-hidden>
                        <span
                          className="block h-2 rounded bg-primary"
                          style={{ width: `${topic.barPct}%` }}
                        />
                      </span>
                    </span>
                    <span className="flex items-center gap-1 font-tabular text-right">
                      {topic.questions}{" "}
                      <span className="text-xs text-muted-foreground">
                        questões ({pct(topic.shareOfSubject)})
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                    </span>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Peso por disciplina:{" "}
        <a className="underline" href={OPEN_DATA_URL} target="_blank" rel="noreferrer">
          {OPEN_DATA_ATTRIBUTION}
        </a>
        , arquivo peso-das-materias do acervo — referência de estudo, pendente de conferência
        item a item contra os documentos oficiais. Presença por tópico: contagem ao vivo das
        questões publicadas do banco da plataforma.
      </p>
    </div>
  );
}
