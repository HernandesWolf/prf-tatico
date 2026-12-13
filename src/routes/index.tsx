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
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PRF TÁTICO 2.0 — Preparação Estratégica para Concursos PRF (2027+)" },
      {
        name: "description",
        content:
          "Plataforma independente de preparação para a PRF, com referência inicial no edital de 2021 e recursos em evolução.",
      },
      { property: "og:title", content: "PRF TÁTICO 2.0 — Preparação Estratégica PRF" },
      {
        property: "og:description",
        content: "PREPARAÇÃO ESTRATÉGICA. INTELIGÊNCIA. DESEMPENHO. RESULTADO.",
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
    title: "Central de Comando",
    phase: "Disponível",
    description:
      "Horas estudadas, cobertura, domínio, acertos e prontidão calculados sobre os seus próprios registros.",
    links: [
      { to: "/dashboard", label: "Abrir painel" },
      { to: "/mentor", label: "Recomendações" },
    ],
  },
  {
    icon: FileCheck2,
    title: "Edital Verticalizado",
    phase: "Disponível",
    description: "Acompanhamento tópico a tópico, com o edital PRF 2021 como referência.",
    links: [
      { to: "/edital", label: "Abrir edital" },
      { to: "/onboarding", label: "Definir estratégia" },
    ],
  },
  {
    icon: Target,
    title: "Questões & Revisão",
    phase: "Em ampliação",
    description:
      "Questões com origem identificada, caderno de erros, flashcards e revisão espaçada. Hoje: Trânsito e Direito Constitucional, Penal e Administrativo.",
    links: [
      { to: "/questoes", label: "Resolver questões" },
      { to: "/erros", label: "Caderno de erros" },
      { to: "/revisoes", label: "Revisões" },
    ],
  },
  {
    icon: Crosshair,
    title: "Simulados & Banca",
    phase: "Disponível",
    description:
      "Simulado cronometrado, folha de respostas e raio-x da PRF 2021 (amostra de uma prova).",
    links: [
      { to: "/simulado", label: "Fazer simulado" },
      { to: "/provas", label: "Folha de respostas" },
      { to: "/banca", label: "Ver a banca" },
    ],
  },
  {
    icon: BookOpen,
    title: "Biblioteca",
    phase: "Disponível",
    description:
      "Provas anteriores, editais, gabaritos e legislação, com link para a fonte oficial.",
    links: [{ to: "/biblioteca", label: "Abrir biblioteca" }],
  },
  {
    icon: Brain,
    title: "Redação & TAF",
    phase: "Disponível",
    description:
      "Temas de treino autorais com cronômetro e autoavaliação, e calculadora de pontuação do teste físico.",
    links: [
      { to: "/redacao", label: "Treinar redação" },
      { to: "/taf", label: "Calcular TAF" },
    ],
  },
] as const;

const METHODOLOGY_STEPS = [
  {
    step: "01",
    to: "/onboarding" as const,
    cta: "Fazer diagnóstico",
    title: "Diagnóstico Operacional",
    detail:
      "Mapeamento honesto de carga horária semanal, dias disponíveis, experiência prévia e seu nível em cada disciplina antes de montar qualquer grade.",
  },
  {
    step: "02",
    to: "/edital" as const,
    cta: "Abrir edital",
    title: "Verticalização Histórica → 2027+",
    detail:
      "Cada tópico é acompanhado separadamente em cobertura, revisões, questões resolvidas e vulnerabilidades — estudar uma vez não significa dominar.",
  },
  {
    step: "03",
    to: "/dashboard" as const,
    cta: "Ver painel",
    title: "Execução Mensurada",
    detail:
      "Cada sessão registrada alimenta imediatamente o painel de evolução, consistência semanal e a recomendação de Próxima Ação Estratégica.",
  },
  {
    step: "04",
    to: "/mentor" as const,
    cta: "Ver recomendações",
    title: "Correção de Rota Contínua",
    detail:
      "As recomendações mostram os dados que as motivaram. O modelo aceita novos editais sem apagar seu histórico.",
  },
];

const FAQ_ITEMS = [
  {
    q: "O PRF TÁTICO tem vínculo oficial com a Polícia Rodoviária Federal?",
    a: "Não. O PRF TÁTICO é uma plataforma independente de tecnologia educacional, sem qualquer vínculo institucional, convênio ou endosso da Polícia Rodoviária Federal (PRF) ou de bancas examinadoras.",
  },
  {
    q: "O sistema serve apenas para o edital de 2021 ou também para os concursos de 2027 em diante?",
    a: "A estrutura prevê múltiplos ciclos e versões de edital. A referência atualmente cadastrada é o edital PRF 2021; novos editais e fontes precisam ser incorporados e validados antes de serem apresentados como conteúdo disponível.",
  },
  {
    q: "O Indicador de Prontidão prevê aprovação na prova?",
    a: "Não. Ele é um índice operacional transparente (0 a 100) calculado a partir de cinco variáveis verificáveis: cobertura do edital (25%), domínio efetivo (25%), taxa de acertos (20%), cumprimento semanal de horas (15%) e consistência (15%).",
  },
  {
    q: "Quais módulos já estão funcionais nesta versão?",
    a: "Painel, edital verticalizado, banco de questões, caderno de erros, flashcards, revisão espaçada, simulado, folha de respostas, biblioteca, inteligência de banca, redação, TAF e recomendações de estudo. A conversa com IA generativa está desligada e o acervo de questões ainda cobre só parte do edital.",
  },
  {
    q: "As questões são de provas oficiais?",
    a: "As questões publicadas no banco institucional são inéditas, geradas com IA a partir do texto de lei, e identificadas como tal. Elas não passaram por revisão humana individual. Confira a fonte citada em cada uma.",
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
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="focus:outline-none">
            <BrandMark />
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#arquitetura" className="transition-colors hover:text-foreground">
              Módulos
            </a>
            <a href="#metodologia" className="transition-colors hover:text-foreground">
              Metodologia
            </a>
            <a href="#prontidao" className="transition-colors hover:text-foreground">
              Inteligência
            </a>
            <a href="#faq" className="transition-colors hover:text-foreground">
              FAQ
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
                    <span className="hidden sm:inline">Central de Comando</span>
                    <span className="sm:hidden">Painel</span>
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/auth" search={{ mode: "login", redirect: undefined }}>
                    Entrar
                  </Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/auth" search={{ mode: "signup", redirect: undefined }}>
                    Criar conta
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
        <nav
          aria-label="Seções da página"
          className="flex gap-6 overflow-x-auto px-4 pb-2 text-sm text-muted-foreground md:hidden"
        >
          <a href="#arquitetura">Módulos</a>
          <a href="#metodologia">Metodologia</a>
          <a href="#prontidao">Inteligência</a>
          <a href="#faq">FAQ</a>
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

        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8 lg:py-40">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="max-w-3xl"
          >
            <p className="font-tabular mb-5 inline-flex items-center gap-2 text-xs font-medium tracking-[0.2em] text-primary uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              PREPARAÇÃO ESTRATÉGICA · REFERÊNCIA PRF 2021 · MVP EM EVOLUÇÃO
            </p>
            <h1 className="font-display text-5xl font-bold tracking-tight text-foreground sm:text-6xl lg:text-7xl">
              Estudo de precisão para os próximos concursos da{" "}
              <span className="text-primary">PRF</span>.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
              Organize sua preparação com acompanhamento do edital, planejamento de estudos e
              evolução mensurável, com conteúdo e recursos ampliados por etapas, sempre com origem
              identificada.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Button asChild size="lg" className="h-12 px-7 text-base font-semibold">
                {isSignedIn ? (
                  <Link to="/dashboard">
                    Abrir Central de Comando
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                ) : (
                  <Link to="/auth" search={{ mode: "signup", redirect: undefined }}>
                    Iniciar Preparação Agora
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
                <a href="#metodologia">Conhecer a Metodologia</a>
              </Button>
            </div>
            <p className="mt-8 text-xs text-muted-foreground">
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
              Arquitetura modular orientada a dados reais
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Os módulos são integrados progressivamente. Recursos disponíveis e itens em
              desenvolvimento são identificados com transparência.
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
                      <span className="font-tabular rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                        {pillar.phase}
                      </span>
                    </div>
                    <h3 className="font-display mt-4 text-lg font-semibold text-foreground">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {pillar.description}
                    </p>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-border/60 pt-4">
                    {pillar.links.map((link) => (
                      <Link
                        key={link.to}
                        to={link.to}
                        className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                      >
                        {link.label}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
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
                Disciplina convertida em método
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                A maioria dos candidatos confunde horas passivas com evolução real. O PRF TÁTICO
                separa cobertura de domínio e prioriza exatamente onde você perde pontos.
              </p>
              <div className="mt-6 space-y-2.5 text-sm text-foreground">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  <span>Zero métricas inventadas ou gráficos simulados</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  <span>Referência inicial: edital PRF 2021, com fontes identificadas</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  <span>Modo escuro tático e modo claro para leitura longa</span>
                </div>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
              {METHODOLOGY_STEPS.map((item) => (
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
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary group-hover:underline">
                    {item.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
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
                  Metodologia Transparente
                </span>
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold">
                Indicador de Prontidão sem caixa-preta
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Em vez de promessas de aprovação, você acompanha exatamente a composição do seu
                preparo em cinco dimensões mensuráveis:
              </p>
              <dl className="mt-6 space-y-3 text-sm">
                {[
                  ["Cobertura do Edital", "25%"],
                  ["Domínio Efetivo (itens dominados)", "25%"],
                  ["Aproveitamento em Questões", "20%"],
                  ["Cumprimento de Meta Semanal", "15%"],
                  ["Consistência (dias ativos)", "15%"],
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
                    Biblioteca & Legislação
                  </span>
                </div>
                <h3 className="font-display mt-2 text-xl font-semibold">
                  Fontes oficiais, integridade e rastreabilidade
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  A Biblioteca reúne provas, editais, gabaritos e legislação com link para a fonte
                  oficial, sem distribuir cópias de conteúdo protegido.
                </p>
                <Button asChild variant="link" className="mt-3 px-0">
                  <Link to="/biblioteca">
                    Abrir biblioteca <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>

              <div className="rounded-xl border border-border bg-card p-7">
                <div className="flex items-center gap-2.5 text-primary">
                  <Layers className="h-5 w-5" />
                  <span className="font-tabular text-xs font-semibold tracking-widest uppercase">
                    Inteligência Artificial Responsável
                  </span>
                </div>
                <h3 className="font-display mt-2 text-xl font-semibold">
                  Assistência pedagógica sem inventar estatísticas
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Cálculos, pontuação e métricas são determinísticos. O Mentor recomenda o próximo
                  passo a partir dos seus dados; a conversa com IA generativa está desligada.
                </p>
                <Button asChild variant="link" className="mt-3 px-0">
                  <Link to="/uso-de-ia">
                    Como usamos IA <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 border-b border-border py-20 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold tracking-tight">Perguntas Frequentes</h2>
          <Accordion type="single" collapsible className="mt-8">
            {FAQ_ITEMS.map((item, idx) => (
              <AccordionItem key={item.q} value={`faq-${idx}`}>
                <AccordionTrigger className="text-left text-base font-medium">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="tactical-grid border-b border-border py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Estruture sua preparação com rigor operacional
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
            Crie sua conta, calibre seu diagnóstico no onboarding e assuma o controle real do edital
            rumo aos concursos de 2027 em diante.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button asChild size="lg" className="h-12 px-8 font-semibold">
              {isSignedIn ? (
                <Link to="/dashboard">
                  Acessar Central de Comando
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              ) : (
                <Link to="/auth" search={{ mode: "signup", redirect: undefined }}>
                  Começar Agora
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
