import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de Privacidade e LGPD — PRF TÁTICO" },
      {
        name: "description",
        content: "Como o PRF TÁTICO coleta, protege, exporta e exclui seus dados pessoais.",
      },
      { property: "og:title", content: "Política de Privacidade — PRF TÁTICO" },
      { property: "og:description", content: "Diretrizes de privacidade e controle de dados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacidadePage,
});

function PrivacidadePage() {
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
        <h1 className="font-display text-3xl font-bold">Política de Privacidade</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Princípios de minimização, transparência e controle do titular orientados pela LGPD.
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="font-display text-lg font-semibold text-foreground">
              1. Dados coletados e finalidade
            </h2>
            <p className="mt-2">
              Coletamos apenas as informações estritamente necessárias para operar sua preparação:
              nome, e-mail de autenticação, metas semanais, disponibilidade de estudo, progresso no
              edital verticalizado e registros de sessões de estudo.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground">
              2. Isolamento e segurança
            </h2>
            <p className="mt-2">
              Todos os registros individuais são protegidos por políticas de isolamento por usuário
              no banco de dados (Row-Level Security). Nenhum outro candidato tem acesso ao seu
              histórico, anotações ou estatísticas pessoais.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground">
              3. Seus direitos (Exportação e Exclusão)
            </h2>
            <p className="mt-2">
              Na tela de Perfil e Configurações, você pode corrigir seus dados, exportar uma cópia
              integral em formato JSON ou excluir permanentemente sua conta e todos os registros
              associados a qualquer momento.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
