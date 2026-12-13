import { Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getBancaInsights,
  getBlueprint,
  getContestStats,
  OPEN_DATA_ATTRIBUTION,
  OPEN_DATA_URL,
} from "@/lib/library-catalog";

const pct = (value: number) => `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export function BancaPage() {
  const insights = getBancaInsights();
  const blueprint = getBlueprint();
  const stats = getContestStats();
  const maxItems = Math.max(...insights.weights.map((entry) => entry.items));

  return (
    <div className="space-y-6">
      <header>
        <p className="font-tabular text-xs text-primary">INTELIGÊNCIA DE BANCA · CEBRASPE</p>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold">
          <BarChart3 className="h-7 w-7 text-primary" /> O que a prova de 2021 mostra
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Amostra explícita: <strong>uma prova</strong> (PRF 2021, Cebraspe, {insights.totalItems}{" "}
          itens, {insights.disciplines} disciplinas). Os números abaixo são os dados do acervo e
          somas diretas deles, não previsão da próxima prova. {blueprint.scoringRuleSummary}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {insights.byBlock.map(({ block, items, pctOfExam }) => (
          <Link
            key={block}
            to="/edital"
            search={{ bloco: `Bloco ${block}` }}
            aria-label={`Ver o Bloco ${block} no Edital Verticalizado`}
            className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Card className="h-full transition-colors group-hover:border-primary/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Bloco {block} do edital 2021</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-tabular text-3xl font-bold text-primary">{items} itens</p>
                <p className="text-xs text-muted-foreground">{pct(pctOfExam)} da prova objetiva</p>
                <p className="mt-3 flex items-center gap-1 text-xs font-medium text-primary">
                  Ver no edital
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Peso por disciplina (itens aplicados em 2021)</CardTitle>
          <p className="text-xs text-muted-foreground">
            As 3 maiores somam {insights.topThreeItems} de {insights.totalItems} itens (
            {pct((insights.topThreeItems / insights.totalItems) * 100)}):{" "}
            {insights.topThree.map((entry) => entry.subject).join(", ")}.
          </p>
          <p className="text-xs font-medium text-primary">
            Toque numa disciplina para estudar agora — cada clique vira prática.
          </p>
        </CardHeader>
        <CardContent className="space-y-2">
          {insights.weights.map((entry) => (
            <Link
              key={entry.subject}
              to="/questoes"
              search={{ disciplina: entry.subject }}
              aria-label={`Praticar questões de ${entry.subject} no Banco de Questões`}
              className="group -mx-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap gap-x-2">
                  <span className="font-medium">{entry.subject}</span>
                  <span className="text-xs text-muted-foreground">
                    Bloco {entry.block}
                    {entry.annulledEnglish > 0 &&
                      ` · ${entry.annulledEnglish} anulada(s) no gabarito definitivo`}
                  </span>
                </div>
                <div className="mt-1 h-2 rounded bg-muted" aria-hidden>
                  <div
                    className="h-2 rounded bg-primary"
                    style={{ width: `${(entry.items / maxItems) * 100}%` }}
                  />
                </div>
              </div>
              <p className="flex items-center gap-1 font-tabular text-right">
                {entry.items}{" "}
                <span className="text-xs text-muted-foreground">({pct(entry.pctOfExam)})</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
              </p>
            </Link>
          ))}
          <p className="pt-2 text-xs text-muted-foreground">
            Itens anulados no gabarito definitivo: {insights.annulledEnglish} na opção Inglês e{" "}
            {insights.annulledSpanish} na opção Espanhol (soma da coluna do arquivo-fonte).
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Nota de corte e margem de erro (2021)</CardTitle>
            <p className="text-xs text-muted-foreground">
              Com a regra +1/−1/0, o arquivo do acervo registra quantos acertos a nota de corte
              exigia se todos os demais itens fossem marcados e errados.
            </p>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-2 font-medium">Lista</th>
                  <th className="py-2 font-medium">Corte</th>
                  <th className="py-2 font-medium">Acertos</th>
                  <th className="py-2 font-medium">Erros tolerados</th>
                </tr>
              </thead>
              <tbody>
                {insights.neededCorrect.map((row) => (
                  <tr key={row.list} className="border-b border-border/60">
                    <td className="py-2">{row.list}</td>
                    <td className="py-2 font-tabular">{row.cutoff}</td>
                    <td className="py-2 font-tabular">{row.correctNeeded}</td>
                    <td className="py-2 font-tabular">{row.errorsTolerated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
              {stats.cutoffs.map((row) => (
                <li key={`${row.lista}-${row.fase}`}>
                  {row.lista} · {row.fase}: mínima {row.nota_minima} de{" "}
                  {row.pontuacao_maxima_da_fase}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Concorrência e ritmo do concurso</CardTitle>
            <p className="text-xs text-muted-foreground">
              Histórico registrado no acervo; ciclos diferentes têm vagas e contexto diferentes.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-2 font-medium">Ciclo</th>
                  <th className="py-2 font-medium">Inscritos</th>
                  <th className="py-2 font-medium">Por vaga</th>
                  <th className="py-2 font-medium">Edital → prova</th>
                </tr>
              </thead>
              <tbody>
                {stats.competition.map((row) => {
                  const timeline = stats.timeline.find((entry) => entry.ciclo === row.ciclo);
                  return (
                    <tr key={row.ciclo} className="border-b border-border/60">
                      <td className="py-2 font-tabular">{row.ciclo}</td>
                      <td className="py-2 font-tabular">
                        {Number(row.inscritos).toLocaleString("pt-BR")}
                      </td>
                      <td className="py-2 font-tabular">{row.inscritos_por_vaga}</td>
                      <td className="py-2 font-tabular">
                        {timeline ? `${timeline.edital_para_prova_dias} dias` : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="text-xs text-muted-foreground">
              Leitura operacional: em 2021 foram{" "}
              {stats.timeline.find((entry) => entry.ciclo === "2021")?.edital_para_prova_dias} dias
              entre edital e prova objetiva. Quem espera o edital para começar estuda contra o
              relógio; a preparação pré-edital é o que esta plataforma organiza.
            </p>
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        <a className="underline" href={OPEN_DATA_URL} target="_blank" rel="noreferrer">
          {OPEN_DATA_ATTRIBUTION}
        </a>{" "}
        · arquivos peso-das-materias, notas-de-corte, concorrencia e linha-do-tempo do acervo. Dados
        compilados por terceiro, pendentes de conferência item a item contra os documentos oficiais
        da Cebraspe; trate como referência de estudo, não como dado oficial.
      </p>
    </div>
  );
}
