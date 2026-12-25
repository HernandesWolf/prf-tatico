import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Eye, Play, Settings2, CheckCircle2 } from "lucide-react";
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
const metricButtonClass =
  "group cursor-pointer rounded-lg px-3 py-2 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60";

export function ReviewsStudy({ initialSubject = "all" }: { initialSubject?: string }) {
  const { data, act } = useStudy();
  const { data: profile } = useQuery(profileQueryOptions());
  const run = useServerFn(reviewCard);
  const [subject, setSubject] = useState(initialSubject);
  const [settingsOpen, setSettingsOpen] = useState(false);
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
  function start(firstId?: string) {
    const ids = due.map((c) => c.id);
    // Clicar num cartão da fila começa por ele, sem mudar o conjunto da sessão.
    const ordered =
      firstId && ids.includes(firstId) ? [firstId, ...ids.filter((id) => id !== firstId)] : ids;
    setSession(ordered);
    setTotal(ordered.length);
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
      <StudyHeader title="Revisar" active="/revisoes">
        <ReviewSettings open={settingsOpen} onOpenChange={setSettingsOpen} />
      </StudyHeader>
      <div className="grid grid-cols-2 gap-2 border-b border-border py-4 sm:grid-cols-4 sm:gap-4">
        <button
          type="button"
          onClick={() => start()}
          disabled={session !== null || !due.length}
          aria-label={
            due.length
              ? `Iniciar revisão dos ${due.length} cartões pendentes desta seleção`
              : "Nenhum cartão pendente nesta seleção"
          }
          className={metricButtonClass}
        >
          <span className="font-tabular flex items-center gap-1 text-3xl text-primary">
            {m.dueCards}
            <ChevronRight className="h-5 w-5 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">
            Pendentes{due.length ? " · iniciar agora" : ""}
          </span>
        </button>
        <a
          href="#historico-revisoes"
          aria-label="Ver o histórico de revisões concluídas"
          className={metricButtonClass}
        >
          <span className="font-tabular flex items-center gap-1 text-3xl text-primary">
            {m.reviewed}
            <ChevronRight className="h-5 w-5 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">Revisões concluídas</span>
        </a>
        <div className="px-3 py-2">
          <p className="font-tabular text-3xl text-primary">
            {m.recall === null ? "—" : `${m.recall}%`}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Como você se saiu</p>
        </div>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Abrir os ajustes avançados de revisão"
          className={metricButtonClass}
        >
          <span className="font-tabular flex items-center gap-1 text-3xl text-primary">
            {profile?.review_daily_limit ?? 20}
            <ChevronRight className="h-5 w-5 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">Cartões de cada vez · ajustes avançados</span>
        </button>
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
            <Button onClick={() => start()} disabled={!due.length}>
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
            >
              <Button asChild variant="outline">
                <Link to="/flashcards">
                  Ver flashcards
                  <ChevronRight />
                </Link>
              </Button>
            </EmptyStudy>
          ) : (
            <div className="divide-y divide-border">
              {due.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => start(c.id)}
                  aria-label={`Revisar agora: ${c.subject}, ${c.topic || "tema geral"}`}
                  className="group -mx-2 flex w-[calc(100%+1rem)] cursor-pointer flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-4 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-base leading-snug font-medium break-words">
                      {c.subject} · {c.topic || "Tema geral"}
                    </span>
                    <span className="mt-1 line-clamp-2 block max-w-xl text-sm leading-relaxed text-muted-foreground">
                      {c.front}
                    </span>
                  </span>
                  <span className="font-tabular flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
                    {formatStudyDate(c.due_at)}
                    <ChevronRight className="h-4 w-4 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                  </span>
                </button>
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
          <div className="flex min-h-80 flex-col justify-between rounded-lg border border-border bg-card p-5 sm:p-8">
            {revealed ? (
              <p className="whitespace-pre-wrap break-words text-xl leading-relaxed">
                {current.front}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setRevealed(true)}
                aria-label="Revelar a resposta deste cartão"
                className="cursor-pointer rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="block whitespace-pre-wrap break-words text-xl leading-relaxed">
                  {current.front}
                </span>
                <span className="mt-3 block text-xs font-medium text-primary">
                  Toque no cartão para revelar a resposta
                </span>
              </button>
            )}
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
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => setSession(null)}>
              Voltar à fila
            </Button>
            <Button asChild>
              <Link to="/flashcards">
                Ver flashcards
                <ChevronRight />
              </Link>
            </Button>
          </div>
        </div>
      )}
      <section id="historico-revisoes" className="scroll-mt-6 border-t border-border pt-5">
        <h2 className="text-lg font-semibold">Histórico de revisões</h2>
        {data.reviews.length ? (
          <div className="mt-3 divide-y divide-border">
            {data.reviews.slice(0, 15).map((r) => {
              const card = data.cards.find((c) => c.id === r.card_id);
              const content = (
                <>
                  <span>
                    {formatStudyDate(r.created_at)} · {card?.subject ?? "Cartão"}
                  </span>
                  <span className="flex items-center gap-1 text-muted-foreground">
                    {["", "Esqueci", "Difícil", "Lembrei", "Fácil"][r.rating]} →{" "}
                    {formatStudyDate(r.due_at)}
                    {card && (
                      <ChevronRight className="h-3.5 w-3.5 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                    )}
                  </span>
                </>
              );
              return card ? (
                <Link
                  key={r.id}
                  to="/flashcards"
                  search={{ disciplina: card.subject }}
                  aria-label={`Ver os flashcards de ${card.subject}`}
                  className="group -mx-2 flex cursor-pointer flex-wrap justify-between gap-2 rounded-lg px-2 py-3 text-xs transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {content}
                </Link>
              ) : (
                <div key={r.id} className="flex flex-wrap justify-between gap-2 py-3 text-xs">
                  {content}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Nenhuma revisão concluída.</p>
        )}
      </section>
    </div>
  );
}
function ReviewSettings({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { act } = useStudy();
  const { data: profile } = useQuery(profileQueryOptions());
  const run = useServerFn(saveReviewSettings);
  const [retention, setRetention] = useState("90");
  const [limit, setLimit] = useState("20");
  const [max, setMax] = useState("365");
  const [busy, setBusy] = useState(false);
  function changeOpen(value: boolean) {
    onOpenChange(value);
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
    if (await act(() => run({ data: parsed.data }), "Preferências salvas.")) onOpenChange(false);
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
            <span>Quanto você quer lembrar</span>
            <Input
              aria-label="Quanto você quer lembrar"
              type="number"
              min={80}
              max={97}
              value={retention}
              onChange={(e) => setRetention(e.target.value)}
              required
            />
          </Label>
          <Label className="block space-y-2">
            <span>Cartões de cada vez</span>
            <Input
              aria-label="Cartões de cada vez"
              type="number"
              min={5}
              max={100}
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              required
            />
          </Label>
          <Label className="block space-y-2">
            <span>Maior pausa entre revisões (dias)</span>
            <Input
              aria-label="Maior pausa entre revisões (dias)"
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
