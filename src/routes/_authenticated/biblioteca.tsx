import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  ChevronRight,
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

const BIBLIOTECA_ABAS = ["provas", "raio-x", "legislacao", "concurso"] as const;
type BibliotecaAba = (typeof BIBLIOTECA_ABAS)[number];

export const Route = createFileRoute("/_authenticated/biblioteca")({
  validateSearch: (search: Record<string, unknown>): { aba?: BibliotecaAba } =>
    BIBLIOTECA_ABAS.includes(search["aba"] as BibliotecaAba)
      ? { aba: search["aba"] as BibliotecaAba }
      : {},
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
  // Links de outras abas (ex.: Banco de Questões) abrem direto na aba certa via ?aba=.
  // Lido da URL na montagem (a página também é renderizável isolada, sem router).
  const [tab, setTab] = useState<BibliotecaAba>(() => {
    const aba =
      typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("aba");
    return BIBLIOTECA_ABAS.includes(aba as BibliotecaAba) ? (aba as BibliotecaAba) : "provas";
  });

  function openEdition(examYear: number) {
    setTab("provas");
    requestAnimationFrame(() => {
      document
        .getElementById(`biblioteca-edicao-${examYear}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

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
          Os documentos abrem na fonte oficial do Cebraspe; a plataforma não hospeda cópias. Toque
          num resumo para ir direto ao acervo:
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            {
              aba: "provas" as const,
              label: `${editions.length} edições de prova`,
              hint: "provas e editais",
            },
            {
              aba: "provas" as const,
              label: `${documentCount} documentos oficiais`,
              hint: "cadernos e gabaritos",
            },
            {
              aba: "legislacao" as const,
              label: `${legislation.length} normas`,
              hint: "legislação no Planalto",
            },
            {
              aba: "raio-x" as const,
              label: "Mapa item a item",
              hint: "raio-X da última prova",
            },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => setTab(chip.aba)}
              aria-label={`Abrir ${chip.hint} na Biblioteca`}
              className="group flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {chip.label}
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
            </button>
          ))}
        </div>
      </div>

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as BibliotecaAba)}
        className="space-y-5"
      >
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
          <ContestPanel stats={stats} onOpenEdition={openEdition} />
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
    <section
      id={`biblioteca-edicao-${edition.examYear}`}
      className="scroll-mt-24 rounded-xl border border-border bg-card p-4 sm:p-5"
    >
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
            aria-label={`Abrir o portal oficial da edição ${editionLabel(edition)} em nova guia`}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium transition-colors hover:border-primary/60 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Portal oficial <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {edition.notes && <p className="mt-3 text-xs text-muted-foreground">{edition.notes}</p>}

      <ul className="mt-2 divide-y divide-border/70">
        {edition.documents.map((document) => (
          <li key={`${document.documentKind}-${document.bookletCode}-${document.versionNumber}`}>
            <a
              href={document.sourceUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Abrir no Cebraspe: ${document.title} (nova guia)`}
              className="group -mx-2 flex cursor-pointer flex-col gap-1 rounded-lg px-2 py-3 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium group-hover:text-primary">
                  {document.title}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {documentKindLabel(document)}
                  {document.notes ? ` · ${document.notes}` : ""}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
                Abrir no Cebraspe
                <ExternalLink className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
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
      <p className="mt-2 text-xs font-medium text-primary">
        Toque numa disciplina para praticar questões dela — cada clique vira prática.
      </p>

      <div className="mt-4 space-y-1">
        {blueprint.disciplines.map((discipline) => {
          const annulled = Math.max(
            discipline.annulledEnglishOption,
            discipline.annulledSpanishOption,
          );
          return (
            <Link
              key={discipline.discipline}
              to="/questoes"
              search={{ disciplina: discipline.discipline }}
              aria-label={`Praticar questões de ${discipline.discipline} no Banco de Questões`}
              className="group -mx-2 block cursor-pointer rounded-lg px-2 py-2 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium group-hover:text-primary">
                  {discipline.discipline}
                </span>
                <span className="font-tabular flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                  {discipline.itemCount} itens ·{" "}
                  {Math.round((discipline.itemCount / blueprint.totalItems) * 1000) / 10}%
                  <ChevronRight className="h-4 w-4 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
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
            </Link>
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
        <div className="py-10 text-center text-sm text-muted-foreground">
          <p>Nenhuma norma encontrada para essa busca.</p>
          <button
            type="button"
            onClick={() => {
              setTerm("");
              setDiscipline("all");
            }}
            className="mt-3 cursor-pointer rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Limpar busca e ver todas as normas
          </button>
        </div>
      ) : (
        <ul className="mt-2 divide-y divide-border/70">
          {filtered.map((document) => (
            <li key={document.code} className="py-1">
              <a
                href={document.sourceUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`Ler ${document.title} no Planalto, em nova guia`}
                className="group -mx-2 flex cursor-pointer flex-col gap-1 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <span className="min-w-0 text-sm font-medium group-hover:text-primary">
                  {document.title}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
                  Ler no Planalto
                  <ExternalLink className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </a>
              <div className="flex flex-wrap gap-1 px-0 pb-2">
                {document.relatedDisciplines.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setDiscipline(discipline === name ? "all" : name)}
                    aria-pressed={discipline === name}
                    aria-label={`Filtrar a legislação por ${name} (toque de novo para ver todas)`}
                    className={cn(
                      "cursor-pointer rounded px-1.5 py-0.5 text-[10px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      discipline === name
                        ? "bg-primary/15 font-semibold text-primary"
                        : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary",
                    )}
                  >
                    {name}
                  </button>
                ))}
              </div>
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

function ContestPanel({
  stats,
  onOpenEdition,
}: {
  stats: ReturnType<typeof getContestStats>;
  onOpenEdition: (examYear: number) => void;
}) {
  const competitionByCycle = new Map(stats.competition.map((row) => [row.ciclo, row]));
  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="font-display text-lg font-semibold">Ciclos anteriores</h2>
        <p className="mt-1 text-xs font-medium text-primary">
          Toque num ciclo para abrir a prova e os documentos dele aqui na Biblioteca.
        </p>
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
                const examYear = Number(row.ciclo.slice(0, 4));
                return (
                  <tr
                    key={row.ciclo}
                    onClick={() => onOpenEdition(examYear)}
                    className="group cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-muted/60"
                  >
                    <td className="py-2 pr-3 font-semibold">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onOpenEdition(examYear);
                        }}
                        aria-label={`Abrir os documentos da edição ${row.ciclo} na Biblioteca`}
                        className="flex cursor-pointer items-center gap-1 rounded px-1 py-0.5 transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {row.ciclo}
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                      </button>
                    </td>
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
        className="cursor-pointer underline transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
