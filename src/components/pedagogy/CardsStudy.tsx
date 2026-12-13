import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, Eye, EyeOff, Pencil, RefreshCw, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { editCard, toggleFavorite } from "@/lib/pedagogy.functions";
import { cardSchema } from "@/lib/pedagogy-schemas";
import type { PedagogyData } from "@/lib/pedagogy-queries";
import { CardForm, TextField } from "./StudyForms";
import { DeleteEntry } from "./ErrorsStudy";
import { StudyHeader, StudySelect, EmptyStudy, useStudy, formatStudyDate } from "./StudyShared";
export type CardStatusFilter = "all" | "favorite" | "due";

const summaryButtonClass =
  "group cursor-pointer rounded-lg px-3 py-2 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export function CardsStudy({
  initialSubject = "all",
  initialStatus = "all",
}: {
  initialSubject?: string;
  initialStatus?: CardStatusFilter;
}) {
  const { data } = useStudy();
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState(initialSubject);
  const [status, setStatus] = useState<string>(initialStatus);
  const cards = data.cards.filter(
    (c) =>
      (subject === "all" || subject === c.subject) &&
      (status === "all" ||
        (status === "favorite" && c.favorite) ||
        (status === "due" && new Date(c.due_at) <= new Date())) &&
      `${c.front} ${c.back} ${c.topic} ${c.tags.join(" ")}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <div className="space-y-6">
      <StudyHeader title="Flashcards" active="/flashcards">
        <Button asChild variant="outline">
          <Link to="/revisoes">
            <RefreshCw />
            Revisar
          </Link>
        </Button>
        <CardForm />
      </StudyHeader>
      <div className="grid items-end gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground" htmlFor="cards-search">
            Buscar cartão ou tag
          </label>
          <Input id="cards-search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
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
        <StudySelect
          label="Situação"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "Todos os cartões" },
            { value: "favorite", label: "Favoritos" },
            { value: "due", label: "Revisão pendente" },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-end gap-2 border-b border-border pb-4 sm:gap-6">
        {(
          [
            ["Todos os cartões", data.cards.length, "all"],
            [
              "Revisão pendente",
              data.cards.filter((c) => new Date(c.due_at) <= new Date()).length,
              "due",
            ],
            ["Favoritos", data.cards.filter((c) => c.favorite).length, "favorite"],
          ] as const
        ).map(([label, value, filter]) => (
          <button
            key={label}
            type="button"
            onClick={() => setStatus(filter)}
            aria-pressed={status === filter}
            aria-label={`Mostrar flashcards: ${label.toLowerCase()}`}
            className={summaryButtonClass}
          >
            <span className="font-tabular flex items-center gap-1 text-2xl text-primary">
              {value}
              <ChevronRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{label}</span>
          </button>
        ))}
        <p className="font-tabular pb-2 text-xs text-muted-foreground">
          {cards.length} cartão(ões) nesta seleção
        </p>
      </div>
      {!cards.length ? (
        <EmptyStudy
          title="Nenhum flashcard nesta seleção"
          detail="Crie seus cartões ou transforme uma questão em revisão ativa."
        >
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearch("");
                setSubject("all");
                setStatus("all");
              }}
            >
              Limpar filtros e ver todos
            </Button>
            <Button asChild>
              <Link to="/questoes">
                Praticar questões
                <ChevronRight />
              </Link>
            </Button>
          </div>
        </EmptyStudy>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {cards.map((c) => (
            <CardTile
              key={`${c.id}-${c.version}`}
              card={c}
              onTopic={(topic) => setSearch(topic)}
              onTag={(tag) => setSearch(tag)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
function CardTile({
  card: c,
  onTopic,
  onTag,
}: {
  card: PedagogyData["cards"][number];
  onTopic: (topic: string) => void;
  onTag: (tag: string) => void;
}) {
  const { act } = useStudy();
  const run = useServerFn(toggleFavorite);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <article className="flex min-h-72 min-w-0 flex-col rounded-lg border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <Link
            to="/questoes"
            search={{ disciplina: c.subject }}
            aria-label={`Praticar questões de ${c.subject} no Banco de Questões`}
            className="group -mx-1.5 inline-flex cursor-pointer items-center gap-0.5 rounded-md px-1.5 py-1 font-tabular text-xs text-primary transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {c.subject}
            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
          {c.topic ? (
            <button
              type="button"
              onClick={() => onTopic(c.topic)}
              aria-label={`Filtrar flashcards pelo tema ${c.topic}`}
              className="mt-0.5 block cursor-pointer rounded-md px-1.5 py-0.5 text-left text-xs text-muted-foreground underline-offset-2 transition-colors hover:bg-muted/60 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {c.topic}
            </button>
          ) : (
            <p className="mt-1 px-1.5 text-xs text-muted-foreground">Tema geral</p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Favoritar flashcard"
          title="Favoritar flashcard"
          aria-pressed={c.favorite}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await act(() => run({ data: { id: c.id, kind: "card", value: !c.favorite } }));
            setBusy(false);
          }}
        >
          <Star className={c.favorite ? "fill-primary text-primary" : ""} />
        </Button>
      </div>
      <button
        type="button"
        onClick={() => setFlipped(!flipped)}
        aria-pressed={flipped}
        aria-label={flipped ? "Ver a frente do flashcard" : "Ver o verso do flashcard"}
        className="group my-5 flex-1 cursor-pointer rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="block whitespace-pre-wrap break-words text-base leading-relaxed">
          {flipped ? c.back : c.front}
        </span>
        <span className="mt-3 block text-xs font-medium text-primary">
          {flipped ? "Toque para ver a frente" : "Toque para revelar o verso"}
        </span>
      </button>
      {new Date(c.due_at) <= new Date() ? (
        <Link
          to="/revisoes"
          search={{ disciplina: c.subject }}
          aria-label={`Revisar agora os cartões pendentes de ${c.subject}`}
          className="group mb-3 inline-flex cursor-pointer items-center gap-1 self-start rounded-md px-1.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Revisão pendente desde {formatStudyDate(c.due_at)} — revisar agora
          <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      ) : (
        <p className="mb-3 px-1.5 text-xs text-muted-foreground">
          Próxima revisão: {formatStudyDate(c.due_at)} · {c.version} atualização(ões)
        </p>
      )}
      {c.tags.length > 0 && (
        <p className="mb-3 flex flex-wrap gap-1">
          {c.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTag(tag)}
              aria-label={`Filtrar flashcards pela tag ${tag}`}
              className="cursor-pointer rounded-md px-1.5 py-0.5 text-xs text-primary underline-offset-2 transition-colors hover:bg-muted/60 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {tag}
            </button>
          ))}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="sm" onClick={() => setFlipped(!flipped)}>
          {flipped ? <EyeOff /> : <Eye />}
          {flipped ? "Ver frente" : "Ver verso"}
        </Button>
        <div className="flex gap-1">
          <CardEditor card={c} />
          <DeleteEntry id={c.id} kind="card" />
        </div>
      </div>
    </article>
  );
}
function CardEditor({ card: c }: { card: PedagogyData["cards"][number] }) {
  const { act } = useStudy();
  const run = useServerFn(editCard);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [front, setFront] = useState(c.front);
  const [back, setBack] = useState(c.back);
  const [topic, setTopic] = useState(c.topic);
  const [tags, setTags] = useState(c.tags.join(", "));
  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = cardSchema.omit({ question_id: true }).safeParse({
      front,
      back,
      subject: c.subject,
      topic,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revise o cartão.");
      return;
    }
    setBusy(true);
    if (await act(() => run({ data: { id: c.id, values: parsed.data } }), "Cartão atualizado."))
      setOpen(false);
    setBusy(false);
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" aria-label="Editar flashcard" title="Editar flashcard">
          <Pencil />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar flashcard</DialogTitle>
          <DialogDescription>{c.subject}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <TextField label="Frente" value={front} onChange={setFront} multiline required />
          <TextField
            label="Verso"
            value={back}
            onChange={setBack}
            multiline
            required
            maxLength={16000}
          />
          <TextField label="Tema" value={topic} onChange={setTopic} />
          <TextField label="Tags" value={tags} onChange={setTags} />
          <Button type="submit" disabled={busy}>
            {busy ? "Salvando…" : "Salvar alterações"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
