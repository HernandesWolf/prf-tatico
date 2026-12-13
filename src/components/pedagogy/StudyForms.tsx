import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { createQuestion, saveError, saveCard } from "@/lib/pedagogy.functions";
import { questionSchema, errorSchema, cardSchema, ERROR_CAUSES } from "@/lib/pedagogy-schemas";
import { PRF_SUBJECTS } from "@/lib/readiness-engine";
import type { PedagogyData } from "@/lib/pedagogy-queries";
import { StudySelect, useStudy } from "./StudyShared";
const subjects = PRF_SUBJECTS.map((s) => ({ label: s.name, value: s.name }));
export function TextField({
  label,
  value,
  onChange,
  multiline = false,
  required = false,
  maxLength = 12000,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <Label className="block space-y-2">
      <span>{label}</span>
      {multiline ? (
        <Textarea
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          maxLength={maxLength}
          rows={4}
        />
      ) : (
        <Input
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          maxLength={maxLength}
        />
      )}
    </Label>
  );
}
export function QuestionForm() {
  const { data, act } = useStudy();
  const run = useServerFn(createQuestion);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [explanation, setExplanation] = useState("");
  const [subject, setSubject] = useState("Legislação de Trânsito");
  const [topic, setTopic] = useState("");
  const [kind, setKind] = useState("certo_errado");
  const [options, setOptions] = useState(["", "", "", "", ""]);
  const [count, setCount] = useState("4");
  const [answer, setAnswer] = useState("0");
  const [difficulty, setDifficulty] = useState("media");
  const [board, setBoard] = useState("Autoral");
  const [year, setYear] = useState("");
  const [source, setSource] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [originType, setOriginType] = useState("platform_authored");
  const [rights, setRights] = useState("propria");
  const [rightsEvidence, setRightsEvidence] = useState("");
  const [licenseName, setLicenseName] = useState("");
  const [cycle, setCycle] = useState("PRF-2027-BASE");
  const [item, setItem] = useState("none");
  const [tags, setTags] = useState("");
  const ref = data.references.find((r) => r.code === cycle);
  const topicItems = data.items.filter(
    (i) => i.edital_id === ref?.id && i.subject_name === subject,
  );
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!consent) return;
    const parsed = questionSchema.safeParse({
      prompt,
      explanation,
      subject,
      topic,
      question_type: kind,
      options: kind === "certo_errado" ? ["Certo", "Errado"] : options.slice(0, Number(count)),
      correct_index: Number(answer),
      difficulty,
      board,
      exam_year: year ? Number(year) : null,
      source,
      source_url: sourceUrl.trim() || null,
      origin_type: originType,
      rights,
      rights_evidence: rightsEvidence,
      license_name: licenseName.trim() || null,
      edital_code: cycle,
      edital_item_id: item === "none" ? null : item,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revise os campos.");
      return;
    }
    setBusy(true);
    const ok = await act(() => run({ data: parsed.data }), "Questão cadastrada.");
    setBusy(false);
    if (ok) {
      setOpen(false);
      setPrompt("");
      setExplanation("");
      setSource("");
      setSourceUrl("");
      setRightsEvidence("");
      setLicenseName("");
      setConsent(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          Nova questão
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nova questão</DialogTitle>
          <DialogDescription>
            Conteúdo próprio, licenciado ou de uso público autorizado.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <StudySelect
              label="Disciplina"
              value={subject}
              onChange={(v) => {
                setSubject(v);
                setItem("none");
              }}
              options={subjects}
            />
            <TextField label="Tema" value={topic} onChange={setTopic} />
            <StudySelect
              label="Tipo"
              value={kind}
              onChange={(v) => {
                setKind(v);
                setAnswer("0");
              }}
              options={[
                { value: "certo_errado", label: "Certo ou errado" },
                { value: "multipla_escolha", label: "Múltipla escolha" },
              ]}
            />
            <StudySelect
              label="Dificuldade"
              value={difficulty}
              onChange={setDifficulty}
              options={[
                { value: "facil", label: "Fácil" },
                { value: "media", label: "Média" },
                { value: "dificil", label: "Difícil" },
              ]}
            />
          </div>
          <TextField label="Enunciado" value={prompt} onChange={setPrompt} multiline required />
          {kind === "multipla_escolha" && (
            <>
              <StudySelect
                label="Número de alternativas"
                value={count}
                onChange={(v) => {
                  setCount(v);
                  setAnswer("0");
                }}
                options={[2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))}
              />
              {options.slice(0, Number(count)).map((value, i) => (
                <TextField
                  key={i}
                  label={`Alternativa ${String.fromCharCode(65 + i)}`}
                  value={value}
                  onChange={(v) => setOptions((prev) => prev.map((p, j) => (j === i ? v : p)))}
                  required
                  maxLength={3000}
                />
              ))}
            </>
          )}
          <StudySelect
            label="Gabarito"
            value={answer}
            onChange={setAnswer}
            options={
              kind === "certo_errado"
                ? [
                    { value: "0", label: "Certo" },
                    { value: "1", label: "Errado" },
                  ]
                : options.slice(0, Number(count)).map((_, i) => ({
                    value: String(i),
                    label: `Alternativa ${String.fromCharCode(65 + i)}`,
                  }))
            }
          />
          <TextField
            label="Comentário / Fundamentação"
            value={explanation}
            onChange={setExplanation}
            multiline
            required
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <StudySelect
              label="Referência / Ciclo"
              value={cycle}
              onChange={(v) => {
                setCycle(v);
                setItem("none");
              }}
              options={data.references.map((r) => ({
                value: r.code,
                label: `${r.code} · ${r.cycle_type === "historico" ? "Histórico" : "Ciclo futuro"}`,
              }))}
            />
            <StudySelect
              label="Item do edital"
              value={item}
              onChange={setItem}
              options={[
                { value: "none", label: "Sem vínculo específico" },
                ...topicItems.map((i) => ({ value: i.id, label: i.topic_title })),
              ]}
            />
            <TextField
              label="Banca / Autoria"
              value={board}
              onChange={setBoard}
              required
              maxLength={150}
            />
            <TextField label="Ano (opcional)" value={year} onChange={setYear} maxLength={4} />
            <StudySelect
              label="Origem da questão"
              value={originType}
              onChange={setOriginType}
              options={[
                { value: "platform_authored", label: "Autoral da plataforma" },
                { value: "official", label: "Questão oficial" },
                { value: "adapted", label: "Questão adaptada" },
                { value: "ai_generated", label: "Gerada por IA" },
              ]}
            />
            <StudySelect
              label="Direito de uso"
              value={rights}
              onChange={setRights}
              options={[
                { value: "propria", label: "Questão própria" },
                { value: "licenciada", label: "Conteúdo licenciado" },
                { value: "publica", label: "Uso público autorizado" },
              ]}
            />
            {rights === "licenciada" && (
              <TextField
                label="Nome da licença"
                value={licenseName}
                onChange={setLicenseName}
                required
                maxLength={200}
              />
            )}
            <TextField
              label="Tags (separadas por vírgula)"
              value={tags}
              onChange={setTags}
              maxLength={1000}
            />
          </div>
          <TextField
            label="Fonte / Referência"
            value={source}
            onChange={setSource}
            required
            maxLength={2000}
          />
          <TextField
            label="URL da fonte original (quando disponível)"
            value={sourceUrl}
            onChange={setSourceUrl}
            maxLength={2000}
          />
          <TextField
            label="Evidência dos direitos de uso"
            value={rightsEvidence}
            onChange={setRightsEvidence}
            required
            multiline
            maxLength={4000}
          />
          <Label className="flex items-start gap-2 text-sm">
            <Checkbox
              checked={consent}
              onCheckedChange={(v) => setConsent(v === true)}
              aria-label="Confirmo autorização de uso"
            />
            <span>Confirmo que a origem e os direitos de uso informados foram verificados.</span>
          </Label>
          <Button type="submit" disabled={busy || !consent} className="w-full">
            <Save />
            {busy ? "Salvando…" : "Salvar questão"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function ErrorForm({ entry }: { entry?: PedagogyData["errors"][number] }) {
  const { data, act } = useStudy();
  const run = useServerFn(saveError);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [subject, setSubject] = useState(entry?.subject ?? "Legislação de Trânsito");
  const [topic, setTopic] = useState(entry?.topic ?? "");
  const [description, setDescription] = useState(entry?.description ?? "");
  const [cause, setCause] = useState(entry?.cause ?? "nao_classificado");
  const [correction, setCorrection] = useState(entry?.correction ?? "");
  const [reference, setReference] = useState(entry?.reference ?? "");
  const [cycle, setCycle] = useState(entry?.edital_code ?? "PRF-2027-BASE");
  const [resolved, setResolved] = useState(entry?.resolved ?? false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = errorSchema.safeParse({
      subject,
      topic,
      description,
      cause,
      correction,
      reference,
      edital_code: cycle,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revise os campos.");
      return;
    }
    setBusy(true);
    const ok = await act(
      () => run({ data: { id: entry?.id ?? null, values: parsed.data, resolved } }),
      "Caderno atualizado.",
    );
    setBusy(false);
    if (ok) setOpen(false);
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={entry ? "outline" : "default"} size={entry ? "sm" : "default"}>
          {entry ? <Save /> : <Plus />}
          {entry ? "Editar" : "Registrar erro"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{entry ? "Analisar erro" : "Registro manual"}</DialogTitle>
          <DialogDescription>Causa, correção e referência de estudo.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <StudySelect
              label="Disciplina"
              value={subject}
              onChange={setSubject}
              options={subjects}
            />
            <TextField label="Tema" value={topic} onChange={setTopic} />
          </div>
          <TextField
            label="Descrição"
            value={description}
            onChange={setDescription}
            multiline
            required
          />
          <StudySelect
            label="Causa-raiz"
            value={cause}
            onChange={setCause}
            options={Object.entries(ERROR_CAUSES).map(([value, label]) => ({ value, label }))}
          />
          <TextField
            label="Correção / Plano de ação"
            value={correction}
            onChange={setCorrection}
            multiline
          />
          <TextField label="Referência" value={reference} onChange={setReference} />
          <StudySelect
            label="Referência / Ciclo"
            value={cycle}
            onChange={setCycle}
            options={data.references.map((r) => ({ value: r.code, label: r.code }))}
          />
          <Label className="flex items-center gap-2">
            <Checkbox checked={resolved} onCheckedChange={(v) => setResolved(v === true)} />
            Erro resolvido
          </Label>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Salvando…" : "Salvar análise"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
// O gabarito (correct_index/explanation) só chega ao cliente após uma tentativa registrada (migration 0008).
// Por isso é opcional: sem ele, o verso é pré-preenchido com a anotação de correção do aluno, se houver.
type CardQuestion = {
  id: string;
  prompt: string;
  options: string[];
  subject: string;
  topic: string;
  correct_index?: number;
  explanation?: string;
};
function suggestedBack(question?: CardQuestion, fallback?: string) {
  if (!question) return "";
  if (question.correct_index === undefined) return fallback?.trim() ?? "";
  const answer = question.options[question.correct_index] ?? "";
  return [answer, question.explanation?.trim()].filter(Boolean).join("\n\n");
}
export function CardForm({
  question,
  suggestedAnswer,
}: {
  question?: CardQuestion;
  suggestedAnswer?: string;
}) {
  const client = useQueryClient();
  const run = useServerFn(saveCard);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [front, setFront] = useState(question?.prompt ?? "");
  const [back, setBack] = useState(() => suggestedBack(question, suggestedAnswer));
  const [subject, setSubject] = useState(question?.subject ?? "Legislação de Trânsito");
  const [topic, setTopic] = useState(question?.topic ?? "");
  const [tags, setTags] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = cardSchema.safeParse({
      front,
      back,
      subject,
      topic,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      question_id: question?.id ?? null,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revise os campos.");
      return;
    }
    setBusy(true);
    try {
      await run({ data: parsed.data });
      await client.invalidateQueries({ queryKey: ["pedagogy"] });
      toast.success("Flashcard criado.");
      setOpen(false);
      if (!question) {
        setFront("");
        setBack("");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível criar o flashcard.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={question ? "outline" : "default"}>
          <Plus />
          {question ? "Criar flashcard" : "Novo flashcard"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Novo flashcard</DialogTitle>
          <DialogDescription>Pergunta e resposta para revisão ativa.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <StudySelect
            label="Disciplina"
            value={subject}
            onChange={setSubject}
            options={subjects}
          />
          <TextField label="Tema" value={topic} onChange={setTopic} />
          <TextField label="Frente" value={front} onChange={setFront} multiline required />
          <TextField
            label="Verso"
            value={back}
            onChange={setBack}
            multiline
            required
            maxLength={16000}
          />
          <TextField label="Tags (separadas por vírgula)" value={tags} onChange={setTags} />
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Salvando…" : "Salvar flashcard"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
