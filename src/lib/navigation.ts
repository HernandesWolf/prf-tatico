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
      { to: "/dashboard", label: "Central de Comando", icon: Gauge },
      { to: "/mentor", label: "Mentor", icon: Bot },
    ],
  },
  {
    label: "Estudar",
    items: [
      { to: "/edital", label: "Edital Verticalizado", icon: FileCheck2 },
      { to: "/biblioteca", label: "Biblioteca", icon: Library },
    ],
  },
  {
    label: "Treinar",
    items: [
      { to: "/questoes", label: "Banco de Questões", icon: BookOpen },
      { to: "/simulado", label: "Simulado", icon: Timer },
      { to: "/provas", label: "Folha de Respostas", icon: ClipboardCheck },
      { to: "/redacao", label: "Redação", icon: PenLine },
      { to: "/taf", label: "TAF", icon: Dumbbell },
    ],
  },
  {
    label: "Revisar",
    items: [
      { to: "/erros", label: "Caderno de Erros", icon: CircleAlert },
      { to: "/flashcards", label: "Flashcards", icon: Layers },
      { to: "/revisoes", label: "Revisão Espaçada", icon: RefreshCw },
    ],
  },
  {
    label: "Planejar",
    items: [
      { to: "/banca", label: "Inteligência de Banca", icon: BarChart3 },
      { to: "/incidencia", label: "Mapa de Incidência", icon: Target },
      { to: "/onboarding", label: "Estratégia & Ciclo", icon: Compass },
      { to: "/perfil", label: "Perfil & Metas", icon: Settings },
    ],
  },
] as const;
