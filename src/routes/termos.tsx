import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de Uso — PRF TÁTICO" },
      {
        name: "description",
        content: "Condições de uso, independência institucional e direitos autorais no PRF TÁTICO.",
      },
      { property: "og:title", content: "Termos de Uso — PRF TÁTICO" },
      { property: "og:description", content: "Condições de uso da plataforma PRF TÁTICO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermosPage,
});

function TermosPage() {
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
        <h1 className="font-display text-3xl font-bold">Termos de Uso</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Regras de utilização, transparência institucional e respeito à propriedade intelectual.
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="font-display text-lg font-semibold text-foreground">
              1. Independência institucional
            </h2>
            <p className="mt-2">
              O PRF TÁTICO é uma plataforma independente de apoio à preparação para concursos
              públicos. Não possui vínculo oficial, convênio, representação ou endosso da Polícia
              Rodoviária Federal (PRF), do Ministério da Justiça ou de qualquer banca examinadora.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground">
              2. Referência de editais e indicadores
            </h2>
            <p className="mt-2">
              Os editais verticalizados históricos (2013, 2018, 2021) e a base consolidada para
              ciclos 2027+ servem como referência estratégica de estudo e não garantem o conteúdo de
              futuros editais oficiais. O Indicador de Prontidão não constitui promessa ou previsão
              científica de aprovação.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground">
              3. Integridade de materiais
            </h2>
            <p className="mt-2">
              O usuário compromete-se a utilizar apenas materiais autorizados, próprios ou de
              domínio público oficial, sendo vedada a distribuição indevida de obras protegidas por
              direitos autorais.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
