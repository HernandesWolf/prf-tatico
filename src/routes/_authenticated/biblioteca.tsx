import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  ExternalLink,
  FileText,
  Hourglass,
  Info,
  Landmark,
  Scale,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  OPEN_DATA_ATTRIBUTION,
  OPEN_DATA_URL,
  documentKindLabel,
  editionLabel,
  filterLegislation,
  formatItemRanges,
  getBlueprint,
  getContestStats,
  listExamEditions,
  listLegislation,
  type ExamEdition,
} from "@/lib/library-catalog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/biblioteca")({
  head: () => ({
    meta: [
      { title: "Biblioteca — PRF TÁTICO" },
      {
        name: "description",
        content: "Provas anteriores, gabaritos, editais, legislação e raio-x da prova PRF.",
      },
    ],
  }),
  component: BibliotecaPage,
});

function BibliotecaPage() {
  const editions = useMemo(() => listExamEditions(), []);
  const legislation = useMemo(() => listLegislation(), []);
  const blueprint = useMemo(() => getBlueprint(), []);
  const stats = useMemo(() => getContestStats(), []);
  const documentCount = editions.reduce((total, edition) => total + edition.documents.length, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-tabular text-xs font-medium tracking-[0.18em] text-primary uppercase">
          Acervo · Fontes oficiais
        </p>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Biblioteca
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          {editions.length} edições de prova, {documentCount} documentos oficiais,{" "}
          {legislation.length} normas e o mapa item a item da última prova. Os documentos abrem na
          fonte oficial do Cebraspe; a plataforma não hospeda cópias.
        </p>
      </div>

      <Tabs defaultValue="provas" className="space-y-5">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 sm:w-auto">
          <TabsTrigger value="provas" className="gap-1.5">
            <FileText className="h-3.5 w-3.5" /> Provas e editais
          </TabsTrigger>
          <TabsTrigger value="raio-x" className="gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" /> Raio-X da prova
          </TabsTrigger>
          <TabsTrigger value="legislacao" className="gap-1.5">
            <Scale className="h-3.5 w-3.5" /> Legislação
          </TabsTrigger>
          <TabsTrigger value="concurso" className="gap-1.5">
            <Landmark className="h-3.5 w-3.5" /> Dados do concurso
          </TabsTrigger>
        </TabsList>

        <TabsContent value="provas" className="space-y-4">
          {editions.map((edition) => (
            <EditionCard key={edition.examYear} edition={edition} />
          ))}
        </TabsContent>

        <TabsContent value="raio-x">
          <BlueprintPanel blueprint={blueprint} />
        </TabsContent>

        <TabsContent value="legislacao">
          <LegislationPanel
            documents={legislation}
            disciplines={blueprint.disciplines.map((d) => d.discipline)}
          />
        </TabsContent>

        <TabsContent value="concurso">
          <ContestPanel stats={stats} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EditionCard({ edition }: { edition: ExamEdition }) {
  const date = edition.applicationDate
    ? new Date(`${edition.applicationDate}T12:00:00`).toLocaleDateString("pt-BR")
    : "data a confirmar";

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold">{editionLabel(edition)}</h2>
          <p className="font-tabular text-xs text-muted-foreground">
            {edition.board} · prova em {date} · {edition.documents.length} documentos
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {edition.pending && (
            <Badge variant="outline" className="gap-1 border-warning/50 text-warning">
              <Hourglass className="h-3 w-3" /> Em conferência editorial
            </Badge>
          )}
          <a
            href={edition.officialPortalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted"
          >
            Portal oficial <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {edition.notes && <p className="mt-3 text-xs text-muted-foreground">{edition.notes}</p>}

      <ul className="mt-4 divide-y divide-border/70">
        {edition.documents.map((document) => (
          <li
            key={`${document.documentKind}-${document.bookletCode}-${document.versionNumber}`}
            className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium">{document.title}</p>
              <p className="text-xs text-muted-foreground">
                {documentKindLabel(document)}
                {document.notes ? ` · ${document.notes}` : ""}
              </p>
            </div>
            <a
              href={document.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Abrir no Cebraspe <ExternalLink className="h-3 w-3" />
            </a>
          </li>
        ))}
      </ul>

      {Boolean(edition.knownGaps?.length || edition.blockingReasons?.length) && (
        <div className="mt-3 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
          <p className="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
            <Info className="h-3.5 w-3.5" /> O que ainda falta nesta edição
          </p>
          <ul className="list-disc space-y-0.5 pl-5">
            {[...(edition.blockingReasons ?? []), ...(edition.knownGaps ?? [])].map((gap) => (
              <li key={gap}>{gap}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function BlueprintPanel({ blueprint }: { blueprint: ReturnType<typeof getBlueprint> }) {
  const max = Math.max(...blueprint.disciplines.map((d) => d.itemCount));
  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 className="font-display text-lg font-semibold">
        PRF 2021 · {blueprint.totalItems} itens Certo/Errado
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">{blueprint.scoringRuleSummary}</p>

      <div className="mt-5 space-y-3">
        {blueprint.disciplines.map((discipline) => {
          const annulled = Math.max(
            discipline.annulledEnglishOption,
            discipline.annulledSpanishOption,
          );
          return (
            <div key={discipline.discipline}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium">{discipline.discipline}</span>
                <span className="font-tabular shrink-0 text-xs text-muted-foreground">
                  {discipline.itemCount} itens ·{" "}
                  {Math.round((discipline.itemCount / blueprint.totalItems) * 1000) / 10}%
                </span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(discipline.itemCount / max) * 100}%` }}
                />
              </div>
              <p className="font-tabular mt-0.5 text-[11px] text-muted-foreground">
                Bloco {discipline.editalBlock} · itens {formatItemRanges(discipline.itemNumbers)}
                {annulled > 0 ? ` · ${annulled} anulado${annulled > 1 ? "s" : ""}` : ""}
              </p>
            </div>
          );
        })}
      </div>
      <Attribution />
    </section>
  );
}

function LegislationPanel({
  documents,
  disciplines,
}: {
  documents: ReturnType<typeof listLegislation>;
  disciplines: string[];
}) {
  const [term, setTerm] = useState("");
  const [discipline, setDiscipline] = useState("all");
  const available = disciplines.filter((name) =>
    documents.some((d) => d.relatedDisciplines.includes(name)),
  );
  const filtered = filterLegislation(documents, term, discipline);

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Buscar lei, decreto ou código…"
            className="pl-9"
            aria-label="Buscar legislação"
          />
        </div>
        <Select value={discipline} onValueChange={setDiscipline}>
          <SelectTrigger className="sm:w-64" aria-label="Filtrar por disciplina">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as disciplinas</SelectItem>
            {available.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />O vínculo entre norma
        e disciplina é inicial e ainda será conferido contra o conteúdo programático do edital.
      </p>

      {filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Nenhuma norma encontrada.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border/70">
          {filtered.map((document) => (
            <li
              key={document.code}
              className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">{document.title}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {document.relatedDisciplines.map((name) => (
                    <span
                      key={name}
                      className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>
              <a
                href={document.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Ler no Planalto <ExternalLink className="h-3 w-3" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const LIST_LABEL: Record<string, string> = {
  "ampla-concorrencia": "Ampla concorrência",
  negros: "Negros",
  pcd: "PcD",
};

function ContestPanel({ stats }: { stats: ReturnType<typeof getContestStats> }) {
  const competitionByCycle = new Map(stats.competition.map((row) => [row.ciclo, row]));
  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="font-display text-lg font-semibold">Ciclos anteriores</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full  text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Ciclo</th>
                <th className="hidden py-2 pr-3 font-medium sm:table-cell">Banca</th>
                <th className="hidden py-2 pr-3 font-medium sm:table-cell">Edital → prova</th>
                <th className="py-2 pr-3 text-right font-medium">Vagas</th>
                <th className="py-2 pr-3 text-right font-medium">Inscritos</th>
                <th className="py-2 text-right font-medium">Por vaga</th>
              </tr>
            </thead>
            <tbody className="font-tabular">
              {stats.timeline.map((row) => {
                const competition = competitionByCycle.get(row.ciclo);
                return (
                  <tr key={row.ciclo} className="border-b border-border/60 last:border-0">
                    <td className="py-2 pr-3 font-semibold">{row.ciclo}</td>
                    <td className="hidden py-2 pr-3 sm:table-cell">{row.banca}</td>
                    <td className="hidden py-2 pr-3 sm:table-cell">
                      {row.edital_para_prova_dias ? `${row.edital_para_prova_dias} dias` : "—"}
                    </td>
                    <td className="py-2 pr-3 text-right">{formatNumber(row.vagas)}</td>
                    <td className="py-2 pr-3 text-right">{formatNumber(competition?.inscritos)}</td>
                    <td className="py-2 text-right">{competition?.inscritos_por_vaga ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="font-display text-lg font-semibold">Notas de corte · PRF 2021</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full  text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Lista</th>
                <th className="py-2 pr-3 font-medium">Fase</th>
                <th className="py-2 text-right font-medium">Nota mínima</th>
              </tr>
            </thead>
            <tbody className="font-tabular">
              {stats.cutoffs.map((row) => (
                <tr
                  key={`${row.lista}-${row.fase}`}
                  className="border-b border-border/60 last:border-0"
                >
                  <td className="py-2 pr-3">{LIST_LABEL[row.lista] ?? row.lista}</td>
                  <td className="py-2 pr-3">{row.fase}</td>
                  <td className="py-2 text-right whitespace-nowrap">
                    <span className="font-semibold">{row.nota_minima}</span>
                    <span className="text-xs text-muted-foreground">
                      {" "}
                      / {row.pontuacao_maxima_da_fase}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Attribution />
      </section>
    </div>
  );
}

function Attribution() {
  return (
    <p className={cn("mt-4 text-[11px] text-muted-foreground")}>
      Dado compilado por terceiros, não oficial.{" "}
      <a
        href={OPEN_DATA_URL}
        target="_blank"
        rel="noreferrer"
        className="underline hover:text-foreground"
      >
        {OPEN_DATA_ATTRIBUTION}
      </a>
    </p>
  );
}

function formatNumber(value: string | undefined) {
  if (!value) return "—";
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("pt-BR") : value;
}
