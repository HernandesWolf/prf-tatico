import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { queryKeys } from "@/lib/queries";
import { PRF_SUBJECTS, type EditalItemRecord } from "@/lib/readiness-engine";

interface LogStudySessionDialogProps {
  items: EditalItemRecord[];
  defaultSubject?: string | undefined;
  defaultItemId?: string | undefined;
  triggerLabel?: string;
  triggerVariant?: "default" | "outline" | "secondary";
}

export function LogStudySessionDialog({
  items,
  defaultSubject,
  defaultItemId,
  triggerLabel = "Registrar Sessão",
  triggerVariant = "default",
}: LogStudySessionDialogProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState(defaultSubject || PRF_SUBJECTS[0]!.name);
  const [itemId, setItemId] = useState(defaultItemId || "none");
  const [sessionType, setSessionType] = useState("teoria");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [questionsAnswered, setQuestionsAnswered] = useState("0");
  const [questionsCorrect, setQuestionsCorrect] = useState("0");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const filteredItems = items.filter((item) => item.subject_name === subject);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const mins = Number(durationMinutes);
    const qTotal = Number(questionsAnswered);
    const qRight = Number(questionsCorrect);

    if (!Number.isFinite(mins) || mins < 5 || mins > 720) {
      toast.error("Informe uma duração entre 5 e 720 minutos.");
      return;
    }
    if (!Number.isFinite(qTotal) || qTotal < 0 || !Number.isFinite(qRight) || qRight < 0) {
      toast.error("Valores de questões devem ser maiores ou iguais a zero.");
      return;
    }
    if (qRight > qTotal) {
      toast.error("Questões acertadas não pode superar o total respondido.");
      return;
    }

    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Sessão expirada.");

      const selectedItemId = itemId !== "none" ? itemId : null;

      const { error: sessionErr } = await supabase.from("study_sessions").insert({
        user_id: user.id,
        edital_item_id: selectedItemId,
        subject_name: subject,
        session_type: sessionType,
        duration_minutes: Math.round(mins),
        questions_answered: Math.round(qTotal),
        questions_correct: Math.round(qRight),
        notes: notes.trim() || null,
      });
      if (sessionErr) throw sessionErr;

      // Sync accumulated telemetry into user_edital_progress when linked to an edital item
      if (selectedItemId) {
        const { data: existing } = await supabase
          .from("user_edital_progress")
          .select("*")
          .eq("user_id", user.id)
          .eq("edital_item_id", selectedItemId)
          .maybeSingle();

        const nextStatus =
          existing?.status && existing.status !== "nao_iniciado"
            ? existing.status
            : sessionType === "revisao"
              ? "revisado"
              : "estudado";

        const { error: progErr } = await supabase.from("user_edital_progress").upsert(
          {
            user_id: user.id,
            edital_item_id: selectedItemId,
            status: nextStatus,
            study_minutes: (existing?.study_minutes ?? 0) + Math.round(mins),
            questions_answered: (existing?.questions_answered ?? 0) + Math.round(qTotal),
            questions_correct: (existing?.questions_correct ?? 0) + Math.round(qRight),
            revisions_count:
              (existing?.revisions_count ?? 0) + (sessionType === "revisao" ? 1 : 0),
            last_studied_at: new Date().toISOString(),
          },
          { onConflict: "user_id,edital_item_id" },
        );
        if (progErr) throw progErr;
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.studySessions }),
        queryClient.invalidateQueries({ queryKey: queryKeys.editalProgress }),
      ]);

      toast.success("Sessão registrada nos seus indicadores reais.");
      setNotes("");
      setQuestionsAnswered("0");
      setQuestionsCorrect("0");
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao registrar sessão.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={triggerVariant} size="sm" className="gap-1.5 font-semibold">
          <Plus className="h-4 w-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Registrar Sessão de Estudo</DialogTitle>
          <DialogDescription>
            Cada sessão atualiza horas estudadas, consistência, acertos e o edital verticalizado.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-2 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Disciplina</Label>
              <Select
                value={subject}
                onValueChange={(val) => {
                  setSubject(val);
                  setItemId("none");
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRF_SUBJECTS.map((s) => (
                    <SelectItem key={s.name} value={s.name}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Tipo de atividade</Label>
              <Select value={sessionType} onValueChange={setSessionType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="teoria">Estudo de Teoria</SelectItem>
                  <SelectItem value="questoes">Bateria de Questões</SelectItem>
                  <SelectItem value="revisao">Revisão Ativa</SelectItem>
                  <SelectItem value="lei_seca">Leitura de Lei Seca</SelectItem>
                  <SelectItem value="simulado">Simulado / Prova Anterior</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Tópico do Edital (opcional)</Label>
            <Select value={itemId} onValueChange={setItemId}>
              <SelectTrigger>
                <SelectValue placeholder="Vincular a um item do edital" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sessão geral da disciplina</SelectItem>
                {filteredItems.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.topic_code} — {item.topic_title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="session-mins">Minutos</Label>
              <Input
                id="session-mins"
                type="number"
                min={5}
                max={720}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="session-qtotal">Questões</Label>
              <Input
                id="session-qtotal"
                type="number"
                min={0}
                max={500}
                value={questionsAnswered}
                onChange={(e) => setQuestionsAnswered(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="session-qright">Acertos</Label>
              <Input
                id="session-qright"
                type="number"
                min={0}
                max={500}
                value={questionsCorrect}
                onChange={(e) => setQuestionsCorrect(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="session-notes">Observações (opcional)</Label>
            <Textarea
              id="session-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Errei exceções do art. 20 do CTB; revisar em 3 dias."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar sessão
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}