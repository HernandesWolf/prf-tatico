import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  Filter,
  Info,
  Loader2,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { LogStudySessionDialog } from "@/components/LogStudySessionDialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  editalItemsQueryOptions,
  editalProgressQueryOptions,
  editalReferencesQueryOptions,
  profileQueryOptions,
  queryKeys,
} from "@/lib/queries";
import type {
  EditalItemRecord,
  EditalItemStatus,
  UserProgressRecord,
} from "@/lib/readiness-engine";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/edital")({
  validateSearch: (search: Record<string, unknown>): { bloco?: string; disciplina?: string } => ({
    ...(search["bloco"] === "Bloco I" ||
    search["bloco"] === "Bloco II" ||
    search["bloco"] === "Bloco III"
      ? { bloco: search["bloco"] as string }
      : {}),
    ...(typeof search["disciplina"] === "string" && search["disciplina"]
      ? { disciplina: search["disciplina"] }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "O que cai na prova — PRF TÁTICO" },
      {
        name: "description",
        content:
          "Edital verticalizado multi-ciclos (histórico PRF + ciclo 2027+) com progresso real.",
      },
      { property: "og:title", content: "O que cai na prova — PRF TÁTICO" },
      { property: "og:description", content: "Acompanhamento de cobertura, domínio e revisões." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EditalPage,
});

/**
 * Quantas questões de cada matéria caíram na prova da PRF 2021 (120 no total).
 * Serve para ordenar a lista pelo que mais pesa e explicar isso em português
 * simples. Chaves normalizadas sem acento para casar com os nomes do edital.
 */
const EXAM_QUESTION_COUNT: Record<string, number> = {
  "legislacao de transito": 30,
  "lingua portuguesa": 18,
  "lingua estrangeira": 8,
  ingles: 8,
  espanhol: 8,
  informatica: 7,
  "direito administrativo": 7,
  "direito constitucional": 7,
  "raciocinio logico": 6,
  "raciocinio logico-matematico": 6,
  "etica e cidadania": 6,
  etica: 6,
  "legislacao especial": 6,
  fisica: 5,
  geopolítica: 5,
  geopolitica: 5,
  "direito penal": 5,
  "direito processual penal": 5,
  "direitos humanos": 5,
};

function examQuestionCount(subject: string): number | null {
  const key = subject
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  return EXAM_QUESTION_COUNT[key] ?? null;
}

const STATUS_META: Record<EditalItemStatus, { label: string; badgeClass: string }> = {
  nao_iniciado: {
    label: "Não iniciado",
    badgeClass: "bg-muted text-muted-foreground",
  },
  estudado: {
    label: "Estudado",
    badgeClass: "bg-info/15 text-info",
  },
  revisado: {
    label: "Revisado",
    badgeClass: "bg-primary/15 text-primary",
  },
  dominado: {
    label: "Dominado",
    badgeClass: "bg-success/15 text-success",
  },
  vulneravel: {
    label: "Em construção",
    badgeClass: "bg-primary/15 text-primary",
  },
};

function EditalPage() {
  const queryClient = useQueryClient();
  const { data: profile } = useQuery(profileQueryOptions());
  const { data: references = [], isLoading: loadingRefs } = useQuery(
    editalReferencesQueryOptions(),
  );

  const [selectedCode, setSelectedCode] = useState<string>("");
  const activeCode = selectedCode || profile?.active_edital_code || "PRF-2027-BASE";

  const { data: items = [], isLoading: loadingItems } = useQuery(
    editalItemsQueryOptions(activeCode),
  );
  const { data: progressList = [], isLoading: loadingProgress } = useQuery(
    editalProgressQueryOptions(),
  );

  const { bloco, disciplina } = useSearch({ from: "/_authenticated/edital" });
  const [search, setSearch] = useState("");
  const [blockFilter, setBlockFilter] = useState(bloco ?? "all");
  const [subjectFilter, setSubjectFilter] = useState(disciplina ?? "all");
  // Links vindos de outras abas (Banca, Banco de Questões) filtram sem remontar a página.
  useEffect(() => {
    if (bloco) setBlockFilter(bloco);
  }, [bloco]);
  useEffect(() => {
    if (disciplina) setSubjectFilter(disciplina);
  }, [disciplina]);
  const [statusFilter, setStatusFilter] = useState("all");

  const [editingItem, setEditingItem] = useState<EditalItemRecord | null>(null);
  const [editStatus, setEditStatus] = useState<EditalItemStatus>("nao_iniciado");
  const [editMinutes, setEditMinutes] = useState("0");
  const [editQAnswered, setEditQAnswered] = useState("0");
  const [editQCorrect, setEditQCorrect] = useState("0");
  const [editRevisions, setEditRevisions] = useState("0");
  const [editNextReview, setEditNextReview] = useState("");
  const [editMaterial, setEditMaterial] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const activeRef = useMemo(
    () => references.find((r) => r.code === activeCode) ?? references[0] ?? null,
    [references, activeCode],
  );

  const progressMap = useMemo(
    () => new Map<string, UserProgressRecord>(progressList.map((p) => [p.edital_item_id, p])),
    [progressList],
  );

  const subjects = useMemo(() => Array.from(new Set(items.map((i) => i.subject_name))), [items]);

  const summary = useMemo(() => {
    let covered = 0;
    let mastered = 0;
    let vulnerable = 0;
    let dueReviews = 0;
    const now = new Date();
    for (const item of items) {
      const p = progressMap.get(item.id);
      const st = p?.status ?? "nao_iniciado";
      if (st === "estudado" || st === "revisado" || st === "dominado") covered++;
      if (st === "dominado") mastered++;
      if (st === "vulneravel") vulnerable++;
      if (p?.next_review_at && new Date(p.next_review_at) <= now) dueReviews++;
    }
    const total = items.length || 1;
    return {
      total: items.length,
      covered,
      mastered,
      vulnerable,
      dueReviews,
      coveragePct: Math.round((covered / total) * 100),
      masteryPct: Math.round((mastered / total) * 100),
    };
  }, [items, progressMap]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const st: EditalItemStatus = progressMap.get(item.id)?.status ?? "nao_iniciado";
      if (blockFilter !== "all" && item.block_name !== blockFilter) return false;
      if (subjectFilter !== "all" && item.subject_name !== subjectFilter) return false;
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (q) {
        const haystack =
          `${item.topic_code} ${item.topic_title} ${item.subtopic_title ?? ""} ${item.subject_name}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [items, progressMap, search, blockFilter, subjectFilter, statusFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, { block: string; subject: string; items: EditalItemRecord[] }>();
    for (const item of filteredItems) {
      const key = `${item.block_name}::${item.subject_name}`;
      const existing = map.get(key) ?? {
        block: item.block_name,
        subject: item.subject_name,
        items: [],
      };
      existing.items.push(item);
      map.set(key, existing);
    }
    // Matérias que mais caem na prova aparecem primeiro.
    return Array.from(map.values()).sort(
      (a, b) => (examQuestionCount(b.subject) ?? 0) - (examQuestionCount(a.subject) ?? 0),
    );
  }, [filteredItems]);

  function openItemEditor(item: EditalItemRecord) {
    const p = progressMap.get(item.id);
    setEditingItem(item);
    setEditStatus(p?.status ?? "nao_iniciado");
    setEditMinutes(String(p?.study_minutes ?? 0));
    setEditQAnswered(String(p?.questions_answered ?? 0));
    setEditQCorrect(String(p?.questions_correct ?? 0));
    setEditRevisions(String(p?.revisions_count ?? 0));
    setEditNextReview(p?.next_review_at ? p.next_review_at.slice(0, 10) : "");
    setEditMaterial(p?.material_reference ?? "");
    setEditNotes(p?.notes ?? "");
  }

  async function handleSaveProgress(e: FormEvent) {
    e.preventDefault();
    if (!editingItem) return;

    const mins = Number(editMinutes);
    const qAns = Number(editQAnswered);
    const qCor = Number(editQCorrect);
    const revs = Number(editRevisions);

    if (mins < 0 || qAns < 0 || qCor < 0 || revs < 0) {
      toast.error("Os valores numéricos não podem ser negativos.");
      return;
    }
    if (qCor > qAns) {
      toast.error("Acertos não podem superar o total de questões respondidas.");
      return;
    }

    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Sessão expirada.");

      const { error } = await supabase.from("user_edital_progress").upsert(
        {
          user_id: user.id,
          edital_item_id: editingItem.id,
          status: editStatus,
          study_minutes: Math.round(mins),
          questions_answered: Math.round(qAns),
          questions_correct: Math.round(qCor),
          revisions_count: Math.round(revs),
          last_studied_at: editStatus !== "nao_iniciado" ? new Date().toISOString() : null,
          next_review_at: editNextReview
            ? new Date(`${editNextReview}T12:00:00Z`).toISOString()
            : null,
          material_reference: editMaterial.trim() || null,
          notes: editNotes.trim() || null,
        },
        { onConflict: "user_id,edital_item_id" },
      );
      if (error) throw error;

      await queryClient.invalidateQueries({ queryKey: queryKeys.editalProgress });
      toast.success(`Item ${editingItem.topic_code} atualizado.`);
      setEditingItem(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar progresso.");
    } finally {
      setSaving(false);
    }
  }

  if (loadingRefs || loadingItems || loadingProgress) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Matérias da prova
          </h1>
          <p className="mt-1 text-base text-muted-foreground">
            Toque em uma matéria para estudar. As que mais caem na prova aparecem primeiro.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          <Select value={activeCode} onValueChange={setSelectedCode}>
            <SelectTrigger className="w-full sm:w-[240px]">
              <SelectValue placeholder="Selecionar ciclo" />
            </SelectTrigger>
            <SelectContent>
              {references.map((ref) => (
                <SelectItem key={ref.code} value={ref.code}>
                  {ref.code} ({ref.year})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <LogStudySessionDialog items={items} triggerLabel="Registrar Sessão" />
        </div>
      </div>

      {/* Reference / Historical Disclaimer */}
      {activeRef && (
        <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm leading-relaxed text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div>
            <p className="font-semibold">{activeRef.title}</p>
            <p className="mt-0.5 text-muted-foreground">{activeRef.disclaimer}</p>
          </div>
        </div>
      )}

      <details className="group rounded-xl border border-border bg-card">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 py-3 text-base font-semibold [&::-webkit-details-marker]:hidden">
          Ver detalhes e filtros
          <ChevronRight className="h-5 w-5 transition-transform group-open:rotate-90" />
        </summary>
        <div className="space-y-4 px-4 pb-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "estudado" ? "all" : "estudado")}
          aria-pressed={statusFilter === "estudado"}
          aria-label="Filtrar o edital por cobertura (tópicos estudados ou além) — toque de novo para limpar o filtro"
          className="group cursor-pointer rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-pressed:border-primary"
        >
          <span className="block text-xs text-muted-foreground">Cobertura (Estudado+)</span>
          <p className="font-tabular mt-1 text-2xl font-bold">{summary.coveragePct}%</p>
          <span className="text-[11px] text-muted-foreground">
            {summary.covered} de {summary.total} tópicos
          </span>
          <span className="mt-2 flex items-center gap-1 text-[11px] font-medium text-primary">
            {statusFilter === "estudado" ? "Limpar filtro" : "Ver esses tópicos"}
            <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "dominado" ? "all" : "dominado")}
          aria-pressed={statusFilter === "dominado"}
          aria-label="Filtrar o edital por domínio efetivo (tópicos dominados) — toque de novo para limpar o filtro"
          className="group cursor-pointer rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-pressed:border-primary"
        >
          <span className="block text-xs text-muted-foreground">Domínio Efetivo</span>
          <p className="font-tabular mt-1 text-2xl font-bold text-success">{summary.masteryPct}%</p>
          <span className="text-[11px] text-muted-foreground">
            {summary.mastered} tópicos dominados
          </span>
          <span className="mt-2 flex items-center gap-1 text-[11px] font-medium text-primary">
            {statusFilter === "dominado" ? "Limpar filtro" : "Ver suas conquistas"}
            <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "vulneravel" ? "all" : "vulneravel")}
          aria-pressed={statusFilter === "vulneravel"}
          aria-label="Filtrar o edital por itens para fortalecer — toque de novo para limpar o filtro"
          className="group cursor-pointer rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-pressed:border-primary"
        >
          <span className="block text-xs text-muted-foreground">Itens para Fortalecer</span>
          <p className="font-tabular mt-1 text-2xl font-bold text-destructive">
            {summary.vulnerable}
          </p>
          <span className="text-[11px] text-muted-foreground">Prioridade máxima de reforço</span>
          <span className="mt-2 flex items-center gap-1 text-[11px] font-medium text-primary">
            {statusFilter === "vulneravel" ? "Limpar filtro" : "Fortalecer agora"}
            <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
        <Link
          to="/revisoes"
          aria-label="Abrir as revisões agendadas até hoje"
          className="group cursor-pointer rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="text-xs text-muted-foreground">Revisões Vencidas</span>
          <p className="font-tabular mt-1 text-2xl font-bold text-primary">{summary.dueReviews}</p>
          <span className="text-[11px] text-muted-foreground">Agendadas até hoje</span>
          <span className="mt-2 flex items-center gap-1 text-[11px] font-medium text-primary">
            Revisar agora
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar código ou tópico..."
            className="pl-9"
          />
        </div>

        <Select value={blockFilter} onValueChange={setBlockFilter}>
          <SelectTrigger>
            <Filter className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
            <SelectValue placeholder="Bloco" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os blocos</SelectItem>
            <SelectItem value="Bloco I">Bloco I</SelectItem>
            <SelectItem value="Bloco II">Bloco II (Trânsito)</SelectItem>
            <SelectItem value="Bloco III">Bloco III (Direito)</SelectItem>
          </SelectContent>
        </Select>

        <Select value={subjectFilter} onValueChange={setSubjectFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Disciplina" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as disciplinas</SelectItem>
            {subjects.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="nao_iniciado">Não iniciado</SelectItem>
            <SelectItem value="estudado">Estudado</SelectItem>
            <SelectItem value="revisado">Revisado</SelectItem>
            <SelectItem value="dominado">Dominado</SelectItem>
            <SelectItem value="vulneravel">Em construção</SelectItem>
          </SelectContent>
        </Select>
      </div>

        </div>
      </details>

      {/* Grouped Syllabus */}
      {grouped.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          <p>Nenhum item do edital corresponde aos filtros selecionados.</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={() => {
              setSearch("");
              setBlockFilter("all");
              setSubjectFilter("all");
              setStatusFilter("all");
            }}
          >
            Limpar filtros e ver o edital inteiro
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <section
              key={`${group.block}-${group.subject}`}
              className="rounded-xl border border-border bg-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2 sm:px-4">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      setBlockFilter(blockFilter === group.block ? "all" : group.block)
                    }
                    aria-pressed={blockFilter === group.block}
                    aria-label={`Filtrar o edital pelo ${group.block} (toque de novo para ver todos os blocos)`}
                    className="font-tabular cursor-pointer rounded px-1 py-0.5 text-[11px] font-semibold tracking-wider text-primary uppercase transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {group.block}
                  </button>
                  <h2 className="font-display text-base font-semibold text-foreground">
                    <Link
                      to="/questoes"
                      search={{ disciplina: group.subject }}
                      aria-label={`Praticar questões de ${group.subject} nas Questões`}
                      className="group flex min-w-0 cursor-pointer items-center gap-1 rounded px-1 py-0.5 break-words transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {group.subject}
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                    </Link>
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1">
                  <span className="text-sm text-muted-foreground">
                    {examQuestionCount(group.subject)
                      ? `${examQuestionCount(group.subject)} questões na prova`
                      : `${group.items.length} assuntos`}
                  </span>
                  <Link
                    to="/questoes"
                    search={{ disciplina: group.subject }}
                    aria-label={`Praticar questões de ${group.subject} nas Questões`}
                    className="flex cursor-pointer items-center gap-1 rounded px-1 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Praticar questões
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {(() => {
                const covered = group.items.filter((item) => {
                  const st = progressMap.get(item.id)?.status ?? "nao_iniciado";
                  return st === "estudado" || st === "revisado" || st === "dominado";
                }).length;
                const pct = group.items.length
                  ? Math.round((covered / group.items.length) * 100)
                  : 0;
                return (
                  <div className="border-b border-border px-4 py-3 sm:px-5">
                    <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {covered === 0
                        ? "Você ainda não começou aqui. Comece pelo básico, um assunto de cada vez."
                        : `Você já viu ${covered} de ${group.items.length} assuntos. Continue no seu ritmo.`}
                    </p>
                  </div>
                );
              })()}

              <details className="group/topics">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 py-3 text-base font-medium text-primary [&::-webkit-details-marker]:hidden sm:px-5">
                  Ver os assuntos desta matéria
                  <ChevronRight className="h-5 w-5 transition-transform group-open/topics:rotate-90" />
                </summary>
              <div className="divide-y divide-border/60">
                {group.items.map((item) => {
                  const p = progressMap.get(item.id);
                  const status: EditalItemStatus = p?.status ?? "nao_iniciado";
                  const meta = STATUS_META[status];
                  const acc =
                    p && p.questions_answered > 0
                      ? Math.round((p.questions_correct / p.questions_answered) * 100)
                      : null;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openItemEditor(item)}
                      aria-label={`Registrar progresso no tópico ${item.topic_code}, ${item.topic_title}`}
                      className="group flex w-full cursor-pointer flex-col justify-between gap-3 px-4 py-3.5 text-left sm:px-5 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-tabular text-xs font-semibold text-primary">
                            {item.topic_code}
                          </span>
                          <span className="text-base leading-snug font-medium break-words text-foreground">
                            {item.topic_title}
                          </span>
                        </div>
                        {item.subtopic_title && (
                          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                            {item.subtopic_title}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {p && p.study_minutes > 0 && (
                          <span className="font-tabular text-xs text-muted-foreground">
                            {Math.round((p.study_minutes / 60) * 10) / 10}h
                          </span>
                        )}
                        {acc !== null && (
                          <span className="font-tabular text-xs text-muted-foreground">
                            {acc}% ({p?.questions_answered}q)
                          </span>
                        )}
                        <span
                          className={cn(
                            "font-tabular rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                            meta.badgeClass,
                          )}
                        >
                          {meta.label}
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                      </div>
                    </button>
                  );
                })}
              </div>
              </details>
            </section>
          ))}
        </div>
      )}

      {/* Item Progress Editor Dialog */}
      <Dialog open={Boolean(editingItem)} onOpenChange={(o) => !o && setEditingItem(null)}>
        <DialogContent className="sm:max-w-lg">
          {editingItem && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display">
                  {editingItem.topic_code} — {editingItem.subject_name}
                </DialogTitle>
                <DialogDescription>{editingItem.topic_title}</DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSaveProgress} className="mt-2 space-y-4">
                <div className="space-y-1.5">
                  <Label>Status do tópico</Label>
                  <Select
                    value={editStatus}
                    onValueChange={(v) => setEditStatus(v as EditalItemStatus)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nao_iniciado">Não iniciado</SelectItem>
                      <SelectItem value="estudado">Estudado (cobertura inicial)</SelectItem>
                      <SelectItem value="revisado">Revisado</SelectItem>
                      <SelectItem value="dominado">Dominado (desempenho consolidado)</SelectItem>
                      <SelectItem value="vulneravel">Em construção (fortalecer)</SelectItem>
                    </SelectContent>
                  </Select>
                  {editStatus === "dominado" &&
                    Number(editQAnswered) === 0 &&
                    Number(editRevisions) === 0 && (
                      <p className="flex items-center gap-1.5 text-xs text-warning">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        Atenção: marcar como dominado sem revisões ou questões registradas reduz a
                        precisão do seu diagnóstico.
                      </p>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="space-y-1">
                    <Label htmlFor="ed-mins" className="text-xs">
                      Minutos
                    </Label>
                    <Input
                      id="ed-mins"
                      type="number"
                      min={0}
                      value={editMinutes}
                      onChange={(e) => setEditMinutes(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="ed-revs" className="text-xs">
                      Revisões
                    </Label>
                    <Input
                      id="ed-revs"
                      type="number"
                      min={0}
                      value={editRevisions}
                      onChange={(e) => setEditRevisions(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="ed-qa" className="text-xs">
                      Questões
                    </Label>
                    <Input
                      id="ed-qa"
                      type="number"
                      min={0}
                      value={editQAnswered}
                      onChange={(e) => setEditQAnswered(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="ed-qc" className="text-xs">
                      Acertos
                    </Label>
                    <Input
                      id="ed-qc"
                      type="number"
                      min={0}
                      value={editQCorrect}
                      onChange={(e) => setEditQCorrect(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="ed-next-rev">Próxima revisão</Label>
                    <Input
                      id="ed-next-rev"
                      type="date"
                      value={editNextReview}
                      onChange={(e) => setEditNextReview(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ed-mat">Material de referência</Label>
                    <Input
                      id="ed-mat"
                      value={editMaterial}
                      onChange={(e) => setEditMaterial(e.target.value)}
                      placeholder="Ex.: CTB Arts. 1–25 / Caderno 02"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ed-notes">Observações e pontos de atenção</Label>
                  <Textarea
                    id="ed-notes"
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Anote pegadinhas, artigos importantes ou dúvidas para a próxima revisão..."
                  />
                </div>

                <Link
                  to="/questoes"
                  search={{ disciplina: editingItem.subject_name }}
                  aria-label={`Praticar questões de ${editingItem.subject_name} nas Questões`}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Transformar este tópico em prática: questões de {editingItem.subject_name}
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>

                <div className="flex items-center justify-between pt-2">
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                    <BookOpenCheck className="h-3.5 w-3.5 text-primary" />
                    Salvo na sua conta
                  </span>
                  <div className="flex gap-2">
                    <Button type="button" variant="ghost" onClick={() => setEditingItem(null)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={saving}>
                      {saving ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                      )}
                      Salvar item
                    </Button>
                  </div>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
