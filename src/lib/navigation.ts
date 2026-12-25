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

/**
 * Navegação da Onda B: seis destinos principais sempre visíveis.
 * Todo o restante continua existindo atrás de "Ver mais" — nada foi removido,
 * só deixou de competir pela atenção de quem está começando.
 */
export const NAV_PRIMARY = [
  { to: "/dashboard", label: "Início", icon: Gauge },
  { to: "/edital", label: "Matérias", icon: FileCheck2 },
  { to: "/questoes", label: "Questões", icon: BookOpen },
  { to: "/simulado", label: "Simulado", icon: Timer },
  { to: "/revisoes", label: "Revisar", icon: RefreshCw },
  { to: "/perfil", label: "Minha conta", icon: Settings },
] as const;

export const NAV_MORE_GROUPS = [
  {
    label: "Seu caminho",
    items: [
      { to: "/mentor", label: "Seu próximo passo", icon: Bot },
      { to: "/onboarding", label: "Meu plano", icon: Compass },
      { to: "/biblioteca", label: "Biblioteca", icon: Library },
    ],
  },
  {
    label: "Treinar mais",
    items: [
      { to: "/provas", label: "Folha de respostas", icon: ClipboardCheck },
      { to: "/redacao", label: "Redação", icon: PenLine },
      { to: "/taf", label: "Teste físico (TAF)", icon: Dumbbell },
    ],
  },
  {
    label: "Revisar mais",
    items: [
      { to: "/erros", label: "Caderno de Erros", icon: CircleAlert },
      { to: "/flashcards", label: "Cartões de revisão", icon: Layers },
    ],
  },
  {
    label: "Entender a prova",
    items: [
      { to: "/banca", label: "Como a banca cobra", icon: BarChart3 },
      { to: "/incidencia", label: "O que mais cai", icon: Target },
    ],
  },
] as const;

/** Fonte completa para a busca rápida (Ctrl+K): principais + "Ver mais". */
export const NAV_GROUPS = [
  { label: "Principal", items: NAV_PRIMARY },
  ...NAV_MORE_GROUPS,
] as const;
