import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Eye, EyeOff, Pencil, RefreshCw, Star } from "lucide-react";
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
export function CardsStudy() {
  const { data } = useStudy();
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("all");
  const [status, setStatus] = useState("all");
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
      <p className="font-tabular text-xs text-muted-foreground">{cards.length} cartões</p>
      {!cards.length ? (
        <EmptyStudy
          title="Nenhum flashcard nesta seleção"
          detail="Crie seus cartões ou transforme uma questão em revisão ativa."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {cards.map((c) => (
            <CardTile key={`${c.id}-${c.version}`} card={c} />
          ))}
        </div>
      )}
    </div>
  );
}
function CardTile({ card: c }: { card: PedagogyData["cards"][number] }) {
  const { act } = useStudy();
  const run = useServerFn(toggleFavorite);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <article className="flex min-h-72 min-w-0 flex-col rounded-lg border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-tabular text-xs text-primary">{c.subject}</p>
          <p className="mt-1 text-xs text-muted-foreground">{c.topic || "Tema geral"}</p>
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
      <p className="my-5 flex-1 whitespace-pre-wrap break-words text-base leading-relaxed">
        {flipped ? c.back : c.front}
      </p>
      <p className="mb-3 text-xs text-muted-foreground">
        Próxima revisão: {formatStudyDate(c.due_at)} · {c.version} atualização(ões)
      </p>
      {c.tags.length > 0 && (
        <p className="mb-3 break-words text-xs text-primary">{c.tags.join(" · ")}</p>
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
