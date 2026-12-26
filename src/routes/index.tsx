import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Crosshair,
  FileCheck2,
  Gauge,
  Layers,
  LineChart,
  ShieldCheck,
  Target,
} from "lucide-react";
import heroHighway from "@/assets/hero-highway.jpg";
import { BrandMark } from "@/components/BrandMark";
import { TrustAndFaqSections } from "@/components/home/TrustAndFaqSections";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PRF TÁTICO — Sua preparação para a PRF, diariamente, de onde você estiver" },
      {
        name: "description",
        content:
          "Sua preparação para a PRF, diariamente, de onde você estiver: questões comentadas, revisão e simulado, no celular ou no computador.",
      },
      { property: "og:title", content: "PRF TÁTICO — Sua preparação para a PRF, diariamente, de onde você estiver" },
      {
        property: "og:description",
        content:
          "Questões comentadas, revisão e simulado para o concurso da PRF, no celular ou no computador.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://prf-tatico.vercel.app/" },
      { property: "og:image", content: "https://prf-tatico.vercel.app/og-image.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "PRF TÁTICO — Estude com método. Avance com precisão." },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://prf-tatico.vercel.app/og-image.jpg" },
    ],
  }),
  component: Index,
});

const PLATFORM_PILLARS = [
  {
    icon: Gauge,
    title: "Início",
    description:
      "Veja quanto você já estudou, seus acertos e quanto já avançou, tudo calculado do seu próprio estudo.",
    links: [
      { to: "/dashboard", label: "Abrir meu estudo" },
      { to: "/mentor", label: "Seu próximo passo" },
    ],
  },
  {
    icon: FileCheck2,
    title: "O que cai na prova",
    description: "Todas as matérias da prova, uma por uma, para você saber o que estudar.",
    links: [
      { to: "/edital", label: "Ver as matérias" },
      { to: "/onboarding", label: "Montar meu estudo" },
    ],
  },
  {
    icon: Target,
    title: "Questões e revisão",
    description:
      "Mais de 900 questões comentadas, de todas as matérias da prova, com caderno de erros e cartões de revisão.",
    links: [
      { to: "/questoes", label: "Resolver questões" },
      { to: "/erros", label: "Caderno de erros" },
      { to: "/revisoes", label: "Revisões" },
    ],
  },
  {
    icon: Crosshair,
    title: "Simulado e como a banca cobra",
    description:
      "Simulado com tempo marcado, folha de respostas e um raio-x da última prova da PRF.",
    links: [
      { to: "/simulado", label: "Fazer simulado" },
      { to: "/provas", label: "Folha de respostas" },
      { to: "/banca", label: "Como a banca cobra" },
    ],
  },
  {
    icon: BookOpen,
    title: "Biblioteca",
    description:
      "Provas anteriores, gabaritos e as leis que caem na prova, com link para a fonte oficial.",
    links: [{ to: "/biblioteca", label: "Abrir biblioteca" }],
  },
  {
    icon: Brain,
    title: "Redação e teste físico (TAF)",
    description:
      "Treino de redação com tempo marcado e calculadora de pontos do teste de aptidão física (TAF).",
    links: [
      { to: "/redacao", label: "Treinar redação" },
      { to: "/taf", label: "Calcular o teste físico" },
    ],
  },
] as const;

const METHODOLOGY_STEPS = [
  {
    step: "01",
    to: "/onboarding" as const,
    cta: "Montar meu estudo",
    title: "Conte como você está hoje",
    detail:
      "Você responde poucas perguntas: quanto tempo tem por semana, quais dias consegue estudar e como está em cada matéria.",
  },
  {
    step: "02",
    to: "/edital" as const,
    cta: "Ver as matérias",
    title: "Veja o que cai na prova",
    detail:
      "Cada matéria é acompanhada de perto: o que você já viu, o que já fixou e o que precisa rever.",
  },
  {
    step: "03",
    to: "/dashboard" as const,
    cta: "Ver meu estudo",
    title: "Estude diariamente",
    detail:
      "Cada estudo que você faz conta na hora: seus dias da semana, seus acertos e o próximo passo ficam sempre à vista.",
  },
  {
    step: "04",
    to: "/mentor" as const,
    cta: "Ver meu próximo passo",
    title: "A gente mostra o próximo passo",
    detail:
      "Você não precisa montar o próprio estudo: a plataforma indica o que fazer agora e explica o porquê.",
  },
];

function Index() {
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) setIsSignedIn(Boolean(data.user));
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2 sm:px-6 lg:px-8">
          <Link to="/" className="focus:outline-none">
            <BrandMark />
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#arquitetura" className="transition-colors hover:text-foreground">
              O que você encontra
            </a>
            <a href="#metodologia" className="transition-colors hover:text-foreground">
              Como funciona
            </a>
            <a href="#prontidao" className="transition-colors hover:text-foreground">
              Seu avanço
            </a>
            <a href="#faq" className="transition-colors hover:text-foreground">
              Perguntas
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {isSignedIn ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    await supabase.auth.signOut();
                    setIsSignedIn(false);
                  }}
                >
                  Sair
                </Button>
                <Button asChild size="sm">
                  <Link to="/dashboard">
                    <span className="hidden sm:inline">Meu estudo</span>
                    <span className="sm:hidden">Estudar</span>
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild size="sm">
                  <Link to="/auth" search={{ mode: "signup", redirect: undefined }}>
                    Criar conta grátis
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
        <nav
          aria-label="Seções da página"
          className="flex gap-6 overflow-x-auto px-4 pb-2 text-[15px] text-muted-foreground md:hidden [&>a]:shrink-0 [&>a]:py-1 [&>a]:whitespace-nowrap"
        >
          <a href="#arquitetura">O que você encontra</a>
          <a href="#metodologia">Como funciona</a>
          <a href="#prontidao">Seu avanço</a>
          <a href="#faq">Perguntas</a>
        </nav>
      </header>

      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0">
          <img
            src={heroHighway}
            alt="Rodovia federal ao entardecer com marcação viária em âmbar"
            width={1920}
            height={1088}
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/80 to-background/45 dark:from-background/95 dark:via-background/82 dark:to-background/50" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/40" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-32 lg:px-8 lg:py-40">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="max-w-3xl"
          >
            <p className="font-tabular mb-5 inline-flex items-center gap-2 text-[13px] leading-relaxed font-semibold tracking-wide text-primary uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Para quem vai fazer o concurso da PRF
            </p>
            <h1 className="font-display text-4xl leading-[1.08] font-bold tracking-tight text-foreground text-balance sm:text-6xl lg:text-7xl">
              Sua preparação para a <span className="text-primary">PRF</span>, diariamente, de onde
              você estiver
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
              A gente monta seu estudo do dia: questões, revisão e simulado na ordem certa, no celular
              ou no computador. Você só aperta um botão e estuda.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Button asChild size="lg" className="h-12 px-7 text-base font-semibold">
                {isSignedIn ? (
                  <Link to="/dashboard">
                    Abrir meu estudo
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                ) : (
                  <Link to="/auth" search={{ mode: "signup", redirect: undefined }}>
                    Começar grátis
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                )}
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-12 bg-background/60 px-6 backdrop-blur-sm"
              >
                <a href="#metodologia">Ver como funciona</a>
              </Button>
            </div>
            <p className="mt-8 text-sm leading-relaxed text-muted-foreground">
              Plataforma independente de preparação. Não possui vínculo oficial com a Polícia
              Rodoviária Federal.
            </p>
          </motion.div>
        </div>
      </section>

      <section id="arquitetura" className="scroll-mt-24 border-b border-border py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Tudo o que você precisa para estudar
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Questões, revisão, simulado e um caminho claro, sem você precisar montar o próprio
              estudo.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <h3 className="font-display mt-4 text-lg font-semibold text-foreground">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                      {pillar.description}
                    </p>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-border/60 pt-4">
                    {pillar.links.map((link) => (
                      isSignedIn ? (
                        <Link
                          key={link.to}
                          to={link.to}
                          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                        >
                          {link.label}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <Link
                          key={link.to}
                          to="/auth"
                          search={{ mode: "signup", redirect: undefined }}
                          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                        >
                          {link.label}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="metodologia"
        className="scroll-mt-24 border-b border-border bg-muted/35 py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4">
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Como funciona
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                Estudar muito de uma vez só não é o que aprova. O que funciona é estudar diariamente,
                nas matérias certas, revisando o que você errou.
              </p>
              <div className="mt-6 space-y-2.5 text-sm text-foreground">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  <span>Nenhum número inventado: tudo vem do seu estudo</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  <span>Matérias da última prova da PRF, com a fonte de cada questão</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  <span>Tema escuro e tema claro, para ler sem cansar a vista</span>
                </div>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
              {METHODOLOGY_STEPS.map((item) => (
                isSignedIn ? (
                  <Link
                    key={item.step}
                    to={item.to}
                    className="group block rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/50"
                  >
                    <span className="font-tabular text-xs font-semibold tracking-widest text-primary">
                      ETAPA {item.step}
                    </span>
                    <h3 className="font-display mt-2 text-lg font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary group-hover:underline">
                      {item.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                ) : (
                  <Link
                    key={item.step}
                    to="/auth"
                    search={{ mode: "signup", redirect: undefined }}
                    className="group block rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/50"
                  >
                    <span className="font-tabular text-xs font-semibold tracking-widest text-primary">
                      ETAPA {item.step}
                    </span>
                    <h3 className="font-display mt-2 text-lg font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary group-hover:underline">
                      {item.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                )
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="prontidao" className="scroll-mt-24 border-b border-border py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-8">
              <div className="flex items-center gap-2.5 text-primary">
                <LineChart className="h-5 w-5" />
                <span className="font-tabular text-xs font-semibold tracking-widest uppercase">
                  Seu avanço
                </span>
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold">
                Quanto você já avançou, sem segredo
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Sem promessa de aprovação: você vê exatamente como seu avanço é calculado, em cinco
                partes simples:
              </p>
              <dl className="mt-6 space-y-3 text-sm">
                {[
                  ["Matérias que você já viu", "25%"],
                  ["Matérias que já fixou", "25%"],
                  ["Acertos nas questões", "20%"],
                  ["Meta de horas da semana", "15%"],
                  ["Dias de estudo", "15%"],
                ].map(([label, weight]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between border-b border-border/60 pb-2"
                  >
                    <dt className="text-foreground">{label}</dt>
                    <dd className="font-tabular font-semibold text-primary">{weight}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="flex flex-col justify-between gap-6">
              <div className="rounded-xl border border-border bg-card p-7">
                <div className="flex items-center gap-2.5 text-primary">
                  <BookOpen className="h-5 w-5" />
                  <span className="font-tabular text-xs font-semibold tracking-widest uppercase">
                    Biblioteca
                  </span>
                </div>
                <h3 className="font-display mt-2 text-xl font-semibold">
                  Provas e leis oficiais
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                  Provas anteriores, gabaritos e as leis que caem na prova, sempre com link para a
                  fonte oficial.
                </p>
                <Button asChild variant="link" className="mt-3 px-0">
                  {isSignedIn ? (
                    <Link to="/biblioteca">
                      Abrir biblioteca <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <Link to="/auth" search={{ mode: "signup", redirect: undefined }}>
                      Criar conta grátis <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Link>
                  )}
                </Button>
              </div>

              <div className="rounded-xl border border-border bg-card p-7">
                <div className="flex items-center gap-2.5 text-primary">
                  <Layers className="h-5 w-5" />
                  <span className="font-tabular text-xs font-semibold tracking-widest uppercase">
                    Ajuda sem inventar
                  </span>
                </div>
                <h3 className="font-display mt-2 text-xl font-semibold">
                  Seu próximo passo, sem inventar números
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                  As contas são feitas com o seu estudo de verdade. A plataforma mostra seu próximo
                  passo e explica o porquê.
                </p>
                <Button asChild variant="link" className="mt-3 px-0">
                  {isSignedIn ? (
                    <Link to="/uso-de-ia">
                      Como usamos IA <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <Link to="/auth" search={{ mode: "signup", redirect: undefined }}>
                      Criar conta grátis <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Link>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <TrustAndFaqSections />

      <section className="tactical-grid border-b border-border py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Comece hoje e estude diariamente
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
            Crie sua conta grátis, responda poucas perguntas e faça seu primeiro estudo ainda hoje.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button asChild size="lg" className="h-12 px-8 font-semibold">
              {isSignedIn ? (
                <Link to="/dashboard">
                  Abrir meu estudo
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              ) : (
                <Link to="/auth" search={{ mode: "signup", redirect: undefined }}>
                  Começar grátis
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              )}
            </Button>
          </div>
        </div>
      </section>

      <footer className="bg-card/60 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
            <div>
              <BrandMark />
              <p className="mt-3 max-w-md text-xs leading-relaxed text-muted-foreground">
                PRF TÁTICO é uma plataforma privada e independente de preparação para concursos. Não
                possui vínculo oficial, representação ou endosso da Polícia Rodoviária Federal.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-xs text-muted-foreground">
              <Link to="/privacidade" className="hover:text-foreground">
                Política de Privacidade
              </Link>
              <Link to="/termos" className="hover:text-foreground">
                Termos de Uso
              </Link>
              <Link to="/uso-de-ia" className="hover:text-foreground">
                Uso de Inteligência Artificial
              </Link>
              <span className="inline-flex items-center gap-1.5 text-foreground/80">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                Dados isolados por usuário
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
