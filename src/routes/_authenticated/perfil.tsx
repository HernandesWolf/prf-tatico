import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import {
  ChevronRight,
  Download,
  Eraser,
  KeyRound,
  Loader2,
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { deleteOwnAccount, resetOwnHistory } from "@/lib/account.functions";
import { isLocalDraftKey, isResetConfirmed, RESET_CONFIRMATION_WORD } from "@/lib/history-reset";
import { loadPedagogy } from "@/lib/pedagogy.functions";
import {
  editalProgressQueryOptions,
  editalReferencesQueryOptions,
  profileQueryOptions,
  queryKeys,
  studySessionsQueryOptions,
} from "@/lib/queries";
import { useTheme } from "@/lib/theme";

const PROFILE_FIELDS = [
  "pf-name",
  "pf-edital",
  "pf-hours",
  "pf-date",
  "pf-mode",
  "pf-theme",
  "pf-obj",
] as const;

export const Route = createFileRoute("/_authenticated/perfil")({
  validateSearch: (search: Record<string, unknown>): { campo?: (typeof PROFILE_FIELDS)[number] } =>
    PROFILE_FIELDS.includes(search["campo"] as (typeof PROFILE_FIELDS)[number])
      ? { campo: search["campo"] as (typeof PROFILE_FIELDS)[number] }
      : {},
  head: () => ({
    meta: [
      { title: "Minha conta — PRF TÁTICO" },
      { name: "description", content: "Gerencie suas metas, segurança de acesso e dados LGPD." },
      { property: "og:title", content: "Perfil e Configurações — PRF TÁTICO" },
      { property: "og:description", content: "Configurações da conta PRF TÁTICO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PerfilPage,
});

function focusProfileField(id: string) {
  const field = document.getElementById(id);
  if (!field) return;
  field.scrollIntoView({ behavior: "smooth", block: "center" });
  field.focus({ preventScroll: true });
}

function PerfilPage() {
  const { campo } = Route.useSearch();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const runDeleteAccount = useServerFn(deleteOwnAccount);
  const runResetHistory = useServerFn(resetOwnHistory);
  const runLoadPedagogy = useServerFn(loadPedagogy);
  const [exporting, setExporting] = useState(false);

  const { data: profile, isLoading } = useQuery(profileQueryOptions());
  const { data: references = [] } = useQuery(editalReferencesQueryOptions());
  const { data: progressList = [] } = useQuery(editalProgressQueryOptions());
  const { data: sessions = [] } = useQuery(studySessionsQueryOptions());

  const [fullName, setFullName] = useState("");
  const [objective, setObjective] = useState("");
  const [examDate, setExamDate] = useState("");
  const [weeklyHours, setWeeklyHours] = useState("20");
  const [activeEditalCode, setActiveEditalCode] = useState("PRF-2027-BASE");
  const [studyMode, setStudyMode] = useState("ciclos");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetTyped, setResetTyped] = useState("");
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (campo && !isLoading) focusProfileField(campo);
  }, [campo, isLoading]);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name ?? "");
    setObjective(profile.objective ?? "");
    setExamDate(profile.exam_date ?? "");
    setWeeklyHours(String(profile.weekly_hours_goal ?? 20));
    setActiveEditalCode(profile.active_edital_code ?? "PRF-2027-BASE");
    setStudyMode(profile.study_mode ?? "ciclos");
  }, [profile]);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    const hoursNum = Number(weeklyHours);
    if (!Number.isFinite(hoursNum) || hoursNum < 4 || hoursNum > 60) {
      toast.error("Meta semanal deve ficar entre 4 e 60 horas.");
      return;
    }
    setSavingProfile(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Sessão expirada.");

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim() || null,
          objective: objective.trim() || null,
          exam_date: examDate || null,
          weekly_hours_goal: hoursNum,
          active_edital_code: activeEditalCode,
          study_mode: studyMode,
          theme_preference: theme,
        })
        .eq("id", user.id);
      if (error) throw error;

      await queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      toast.success("Perfil e metas atualizados.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar perfil.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordChange(e: FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("A nova senha deve ter no mínimo 6 caracteres.");
      return;
    }
    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
        ...(currentPassword ? { current_password: currentPassword } : {}),
      } as Parameters<typeof supabase.auth.updateUser>[0]);
      if (error) throw error;
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Senha atualizada com segurança.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível alterar a senha.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleExportData() {
    setExporting(true);
    try {
      const pedagogy = await runLoadPedagogy();
      const payload = {
        exported_at: new Date().toISOString(),
        platform: "PRF TÁTICO 2.0",
        profile,
        edital_progress: progressList,
        study_sessions: sessions,
        pedagogy,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `prf-tatico-dados-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Exportação JSON gerada com seus dados reais.");
    } catch {
      toast.error("Não foi possível exportar seus dados. Tente novamente.");
    } finally {
      setExporting(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    try {
      await runDeleteAccount();
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut();
      toast.success("Conta e dados excluídos permanentemente.");
      navigate({ to: "/", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao excluir conta.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleResetHistory() {
    if (!isResetConfirmed(resetTyped)) return;
    setResetting(true);
    try {
      await runResetHistory({ data: { confirmation: RESET_CONFIRMATION_WORD } });
      // Rascunhos locais (simulado/folha/redação) também somem.
      for (const storage of [window.localStorage, window.sessionStorage]) {
        for (const key of Object.keys(storage)) {
          if (isLocalDraftKey(key)) storage.removeItem(key);
        }
      }
      await queryClient.invalidateQueries();
      setResetOpen(false);
      setResetTyped("");
      toast.success("Histórico resetado. Sua conta e suas metas continuam intactas.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao resetar o histórico.");
    } finally {
      setResetting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="font-tabular text-[13px] font-semibold tracking-wide text-primary uppercase">
          Minha conta
        </p>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Seus dados, suas metas e sua privacidade
        </h1>
      </div>

      <section aria-label="Suas metas — toque para editar" className="space-y-2">
        <p className="text-xs text-muted-foreground">
          Suas metas em um olhar — toque num item para editar o campo correspondente.
        </p>
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3">
          {[
            ["Nome", fullName || "Definir nome", "pf-name"],
            ["Meta semanal", `${weeklyHours || "—"}h por semana`, "pf-hours"],
            [
              "Data da prova",
              examDate
                ? new Date(`${examDate}T12:00:00`).toLocaleDateString("pt-BR")
                : "Definir data",
              "pf-date",
            ],
            ["Ciclo ativo", activeEditalCode, "pf-edital"],
            [
              "Formato de estudo",
              studyMode === "cronograma" ? "Cronograma Semanal" : "Ciclos de Estudo",
              "pf-mode",
            ],
            ["Objetivo", objective || "Definir objetivo", "pf-obj"],
          ].map(([label = "", value = "", fieldId = ""]) => (
            <button
              key={fieldId}
              type="button"
              onClick={() => focusProfileField(fieldId)}
              aria-label={`Editar ${label.toLowerCase()}: ${value}`}
              className="group cursor-pointer rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/60 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
                {label}
                <ChevronRight className="h-4 w-4 shrink-0 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
              </span>
              <span className="mt-1 block text-base leading-snug font-semibold break-words">{value}</span>
            </button>
          ))}
        </div>
      </section>

      <form
        onSubmit={handleSaveProfile}
        className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6"
      >
        <h2 className="font-display text-lg font-semibold">Dados do Candidato e Metas</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pf-name">Nome completo</Label>
            <Input id="pf-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>E-mail da conta</Label>
            <Input value={profile?.email ?? ""} disabled />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pf-edital">Concurso que estou preparando</Label>
            <Select value={activeEditalCode} onValueChange={setActiveEditalCode}>
              <SelectTrigger id="pf-edital" aria-label="Concurso que estou preparando">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {references.map((r) => (
                  <SelectItem key={r.code} value={r.code}>
                    {r.code} ({r.year})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-hours">Meta semanal (horas)</Label>
            <Input
              id="pf-hours"
              type="number"
              min={4}
              max={60}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="pf-date">Data prevista da prova</Label>
            <Input
              id="pf-date"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-mode">Formato de estudo</Label>
            <Select value={studyMode} onValueChange={setStudyMode}>
              <SelectTrigger id="pf-mode" aria-label="Formato de estudo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ciclos">Ciclos de Estudo</SelectItem>
                <SelectItem value="cronograma">Cronograma Semanal</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-theme">Tema visual</Label>
            <Select value={theme} onValueChange={(v) => setTheme(v as "dark" | "light")}>
              <SelectTrigger id="pf-theme" aria-label="Tema visual">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dark">Tema escuro</SelectItem>
                <SelectItem value="light">Claro (Leitura)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pf-obj">Objetivo</Label>
          <Input id="pf-obj" value={objective} onChange={(e) => setObjective(e.target.value)} />
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={savingProfile}>
            {savingProfile ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Salvar alterações
          </Button>
        </div>
      </form>

      <form
        onSubmit={handlePasswordChange}
        className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-semibold">Alterar Senha</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cur-pw">Senha atual</Label>
            <Input
              id="cur-pw"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Necessária para contas com senha"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-pw">Nova senha</Label>
            <Input
              id="new-pw"
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant="outline" disabled={savingPassword}>
            {savingPassword && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Atualizar senha
          </Button>
        </div>
      </form>

      <div className="pt-6">
        <h2 className="font-display text-lg font-semibold">Área de cuidado</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          As ações abaixo apagam dados e não podem ser desfeitas. Só use se tiver certeza.
        </p>
      </div>

      <section className="space-y-4 rounded-xl border border-destructive/40 bg-card p-6">
        <div className="flex items-center gap-2">
          <Eraser className="h-4 w-4 text-destructive" />
          <h2 className="font-display text-lg font-semibold">Apagar meu histórico</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Apaga todo o seu histórico de desempenho: tentativas de questões e simulados, evolução,
          caderno de erros, flashcards e revisões, sessões de estudo, redações, folhas de prova e
          progresso no edital. Sua conta, seu perfil e suas metas continuam intactos — é um recomeço
          limpo, sem excluir a conta.
        </p>
        <AlertDialog
          open={resetOpen}
          onOpenChange={(open) => {
            setResetOpen(open);
            if (!open) setResetTyped("");
          }}
        >
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline">
              <Eraser className="mr-2 h-4 w-4" />
              Apagar meu histórico
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Apagar todo o meu histórico?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação apaga permanentemente seus dados de desempenho e não pode ser desfeita.
                Para confirmar, digite {RESET_CONFIRMATION_WORD} abaixo.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="reset-confirm">Digite {RESET_CONFIRMATION_WORD} para confirmar</Label>
              <Input
                id="reset-confirm"
                value={resetTyped}
                onChange={(e) => setResetTyped(e.target.value)}
                autoComplete="off"
                placeholder={RESET_CONFIRMATION_WORD}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                disabled={!isResetConfirmed(resetTyped) || resetting}
                onClick={(e) => {
                  e.preventDefault();
                  void handleResetHistory();
                }}
              >
                {resetting ? "Apagando..." : "Sim, apagar meu histórico"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>

      <section className="space-y-4 rounded-xl border border-destructive/40 bg-card p-6">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-destructive" />
          <h2 className="font-display text-lg font-semibold">Privacidade e Dados (LGPD)</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Você controla integralmente seus dados. Exporte seu histórico completo em JSON ou exclua
          sua conta de forma permanente.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" onClick={handleExportData} disabled={exporting}>
            <Download className="mr-2 h-4 w-4" />
            {exporting ? "Preparando exportação…" : "Exportar meus dados (JSON)"}
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Excluir minha conta
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmar exclusão definitiva?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação remove permanentemente sua conta, seu progresso no edital verticalizado
                  e todas as sessões de estudo registradas. Não é possível desfazer.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteAccount} disabled={deleting}>
                  {deleting ? "Excluindo..." : "Sim, excluir minha conta"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </section>
    </div>
  );
}
