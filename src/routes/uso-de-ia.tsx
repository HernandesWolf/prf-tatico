import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";

export const Route = createFileRoute("/uso-de-ia")({
  head: () => ({
    meta: [
      { title: "Uso de Inteligência Artificial — PRF TÁTICO" },
      {
        name: "description",
        content: "Diretrizes de transparência e limites no uso de IA dentro do PRF TÁTICO.",
      },
      { property: "og:title", content: "Uso de Inteligência Artificial — PRF TÁTICO" },
      {
        property: "og:description",
        content: "Como a IA atua de forma transparente na plataforma.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UsoDeIaPage,
});

function UsoDeIaPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border px-4 sm:px-8">
        <Link to="/" className="inline-flex items-center gap-3">
          <ArrowLeft className="h-4 w-4 text-muted-foreground" />
          <BrandMark />
        </Link>
        <ThemeToggle />
      </header>

      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h1 className="font-display text-3xl font-bold">
          Transparência sobre Inteligência Artificial
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Princípios de confiabilidade, separação de cálculos e rastreabilidade de fontes.
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="font-display text-lg font-semibold text-foreground">
              1. Cálculos sempre determinísticos
            </h2>
            <p className="mt-2">
              Pontuação, horas estudadas, cobertura do edital, taxa de acertos, consistência e o
              Indicador de Prontidão são sempre calculados por algoritmos verificáveis sobre dados
              reais — nunca estimados ou gerados por modelos de linguagem.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground">
              2. Independência operacional
            </h2>
            <p className="mt-2">
              As funcionalidades essenciais da plataforma (edital, registro de sessões, métricas e
              planejamento) funcionam integralmente mesmo sem conexão com serviços externos de IA.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground">
              3. Fontes e limites pedagógicos
            </h2>
            <p className="mt-2">
              Recursos assistidos por IA planejados para as próximas fases (Mentor IA, revisão de
              discursivas e pesquisa documental) serão sempre identificados como conteúdo gerado por
              IA e nunca substituirão a legislação vigente publicada em fontes oficiais.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
