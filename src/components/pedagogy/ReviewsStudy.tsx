import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye, Play, Settings2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { reviewCard, saveReviewSettings } from "@/lib/pedagogy.functions";
import { reviewSettingsSchema } from "@/lib/pedagogy-schemas";
import { profileQueryOptions } from "@/lib/queries";
import { calculatePedagogyMetrics } from "@/lib/readiness-engine";
import { reviewQueue } from "@/lib/review-engine";
import { StudyHeader, StudySelect, EmptyStudy, useStudy, formatStudyDate } from "./StudyShared";
export function ReviewsStudy() {
  const { data, act } = useStudy();
  const { data: profile } = useQuery(profileQueryOptions());
  const run = useServerFn(reviewCard);
  const [subject, setSubject] = useState("all");
  const [session, setSession] = useState<string[] | null>(null);
  const [total, setTotal] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastDue, setLastDue] = useState("");
  const m = calculatePedagogyMetrics(data);
  const due = reviewQueue(
    data.cards.filter((c) => subject === "all" || c.subject === subject),
    new Date(),
    profile?.review_daily_limit ?? 20,
  );
  const current = session?.length ? data.cards.find((c) => c.id === session[0]) : undefined;
  function start() {
    const ids = due.map((c) => c.id);
    setSession(ids);
    setTotal(ids.length);
    setRevealed(false);
    setLastDue("");
  }
  async function grade(rating: 1 | 2 | 3 | 4) {
    if (!current) return;
    setBusy(true);
    const ok = await act(async () => {
      const dueAt = await run({ data: { id: current.id, rating } });
      setLastDue(dueAt);
    });
    if (ok) {
      setSession((prev) => prev?.slice(1) ?? []);
      setRevealed(false);
    }
    setBusy(false);
  }
  return (
    <div className="space-y-6">
      <StudyHeader title="Revisão Espaçada" active="/revisoes">
        <ReviewSettings />
      </StudyHeader>
      <div className="grid grid-cols-2 gap-4 border-b border-border py-4 sm:grid-cols-4">
        {[
          ["Pendentes", m.dueCards],
          ["Revisões concluídas", m.reviewed],
          ["Recordação declarada", m.recall === null ? "—" : `${m.recall}%`],
          ["Limite por sessão", profile?.review_daily_limit ?? 20],
        ].map(([label, value]) => (
          <div key={label}>
            <p className="font-tabular text-3xl text-primary">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      {session === null ? (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <StudySelect
              label="Disciplina"
              value={subject}
              onChange={setSubject}
              options={[
                { value: "all", label: "Todas" },
                ...Array.from(new Set(data.cards.map((c) => c.subject))).map((v) => ({
                  value: v,
                  label: v,
                })),
              ]}
            />
            <Button onClick={start} disabled={!due.length}>
              <Play />
              Iniciar revisão · {due.length}
            </Button>
          </div>
          {!due.length ? (
            <EmptyStudy
              title="Revisões em dia"
              detail={
                data.cards.length
                  ? "Seus cartões aguardam a próxima data de revisão."
                  : "Nenhum cartão cadastrado. Crie um flashcard para iniciar sua fila."
              }
            />
          ) : (
            <div className="divide-y divide-border">
              {due.map((c) => (
                <div key={c.id} className="flex flex-wrap justify-between gap-3 py-4">
                  <div>
                    <p className="text-sm font-medium">
                      {c.subject} · {c.topic || "Tema geral"}
                    </p>
                    <p className="mt-1 line-clamp-1 max-w-xl text-xs text-muted-foreground">
                      {c.front}
                    </p>
                  </div>
                  <span className="font-tabular text-xs text-muted-foreground">
                    {formatStudyDate(c.due_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      ) : current ? (
        <section className="mx-auto max-w-3xl">
          <div className="mb-4 flex items-center justify-between">
            <p className="font-tabular text-xs text-muted-foreground">
              {total - (session?.length ?? 0) + 1} / {total} · {current.subject}
            </p>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => setSession(null)}>
              Encerrar sessão
            </Button>
          </div>
          <div className="flex min-h-80 flex-col justify-between rounded-lg border border-border bg-card p-6 sm:p-8">
            <p className="whitespace-pre-wrap break-words text-xl leading-relaxed">
              {current.front}
            </p>
            {revealed ? (
              <div className="mt-8 border-t border-border pt-6">
                <p className="text-xs font-semibold text-success">Resposta</p>
                <p className="mt-3 whitespace-pre-wrap break-words text-base leading-relaxed">
                  {current.back}
                </p>
              </div>
            ) : (
              <Button className="mt-8 self-center" onClick={() => setRevealed(true)}>
                <Eye />
                Revelar resposta
              </Button>
            )}
          </div>
          {revealed && (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { rating: 1, label: "Esqueci" },
                { rating: 2, label: "Difícil" },
                { rating: 3, label: "Lembrei" },
                { rating: 4, label: "Fácil" },
              ].map((x) => (
                <Button
                  key={x.rating}
                  disabled={busy}
                  variant={x.rating === 3 ? "default" : "outline"}
                  onClick={() => grade(x.rating as 1 | 2 | 3 | 4)}
                >
                  {x.label}
                </Button>
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="py-12 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
          <h2 className="mt-4 text-2xl font-semibold">Sessão concluída</h2>
          <p className="mt-2 text-sm text-muted-foreground">{total} cartão(ões) revisado(s).</p>
          {lastDue && (
            <p className="mt-2 text-xs text-muted-foreground">
              Último cartão reagendado para {formatStudyDate(lastDue)}.
            </p>
          )}
          <Button className="mt-6" variant="outline" onClick={() => setSession(null)}>
            Voltar à fila
          </Button>
        </div>
      )}
      <section className="border-t border-border pt-5">
        <h2 className="text-lg font-semibold">Histórico de revisões</h2>
        {data.reviews.length ? (
          <div className="mt-3 divide-y divide-border">
            {data.reviews.slice(0, 15).map((r) => (
              <div key={r.id} className="flex flex-wrap justify-between gap-2 py-3 text-xs">
                <span>
                  {formatStudyDate(r.created_at)} ·{" "}
                  {data.cards.find((c) => c.id === r.card_id)?.subject ?? "Cartão"}
                </span>
                <span className="text-muted-foreground">
                  {["", "Esqueci", "Difícil", "Lembrei", "Fácil"][r.rating]} →{" "}
                  {formatStudyDate(r.due_at)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Nenhuma revisão concluída.</p>
        )}
      </section>
    </div>
  );
}
function ReviewSettings() {
  const { act } = useStudy();
  const { data: profile } = useQuery(profileQueryOptions());
  const run = useServerFn(saveReviewSettings);
  const [open, setOpen] = useState(false);
  const [retention, setRetention] = useState("90");
  const [limit, setLimit] = useState("20");
  const [max, setMax] = useState("365");
  const [busy, setBusy] = useState(false);
  function changeOpen(value: boolean) {
    setOpen(value);
    if (value) {
      setRetention(String(Math.round(Number(profile?.review_retention ?? 0.9) * 100)));
      setLimit(String(profile?.review_daily_limit ?? 20));
      setMax(String(profile?.review_max_interval ?? 365));
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = reviewSettingsSchema.safeParse({
      review_retention: Number(retention) / 100,
      review_daily_limit: Number(limit),
      review_max_interval: Number(max),
    });
    if (!parsed.success) {
      toast.error("Revise os limites informados.");
      return;
    }
    setBusy(true);
    if (await act(() => run({ data: parsed.data }), "Preferências salvas.")) setOpen(false);
    setBusy(false);
  }
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Settings2 />
          Preferências
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Preferências de revisão</DialogTitle>
          <DialogDescription>
            Agendamento FSRS adaptado à sua avaliação de memória. A recordação declarada não
            comprova domínio do edital.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Label className="block space-y-2">
            <span>Meta de retenção (%)</span>
            <Input
              aria-label="Meta de retenção (%)"
              type="number"
              min={80}
              max={97}
              value={retention}
              onChange={(e) => setRetention(e.target.value)}
              required
            />
          </Label>
          <Label className="block space-y-2">
            <span>Cartões por sessão</span>
            <Input
              aria-label="Cartões por sessão"
              type="number"
              min={5}
              max={100}
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              required
            />
          </Label>
          <Label className="block space-y-2">
            <span>Intervalo máximo (dias)</span>
            <Input
              aria-label="Intervalo máximo (dias)"
              type="number"
              min={7}
              max={3650}
              value={max}
              onChange={(e) => setMax(e.target.value)}
              required
            />
          </Label>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Salvando…" : "Salvar preferências"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
