import {
  BarChart3,
  BookOpen,
  Bot,
  CircleAlert,
  ClipboardCheck,
  Compass,
  Dumbbell,
  FileCheck2,
  Gauge,
  Layers,
  Library,
  PenLine,
  RefreshCw,
  Settings,
  Target,
  Timer,
} from "lucide-react";

/** Fonte única do menu lateral e da busca rápida (Ctrl+K). */
export const NAV_GROUPS = [
  {
    label: "Hoje",
    items: [
      { to: "/dashboard", label: "Início", icon: Gauge },
      { to: "/mentor", label: "Seu próximo passo", icon: Bot },
    ],
  },
  {
    label: "Estudar",
    items: [
      { to: "/edital", label: "O que cai na prova", icon: FileCheck2 },
      { to: "/biblioteca", label: "Biblioteca", icon: Library },
    ],
  },
  {
    label: "Treinar",
    items: [
      { to: "/questoes", label: "Questões", icon: BookOpen },
      { to: "/simulado", label: "Simulado", icon: Timer },
      { to: "/provas", label: "Folha de respostas", icon: ClipboardCheck },
      { to: "/redacao", label: "Redação", icon: PenLine },
      { to: "/taf", label: "Teste físico (TAF)", icon: Dumbbell },
    ],
  },
  {
    label: "Revisar",
    items: [
      { to: "/erros", label: "Caderno de Erros", icon: CircleAlert },
      { to: "/flashcards", label: "Cartões de revisão", icon: Layers },
      { to: "/revisoes", label: "Revisar", icon: RefreshCw },
    ],
  },
  {
    label: "Planejar",
    items: [
      { to: "/banca", label: "Como a banca cobra", icon: BarChart3 },
      { to: "/incidencia", label: "O que mais cai", icon: Target },
      { to: "/onboarding", label: "Meu plano", icon: Compass },
      { to: "/perfil", label: "Minha conta", icon: Settings },
    ],
  },
] as const;
