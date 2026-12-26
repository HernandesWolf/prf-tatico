import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BookOpenCheck, CircleAlert, Layers, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { pedagogyQueryOptions, pedagogyMetricsQueryOptions } from "@/lib/pedagogy-queries";
import type { ReactNode } from "react";

export function StudySelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label className="block text-sm font-medium text-muted-foreground">{label}</label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
export function useStudy() {
  const { data } = useSuspenseQuery(pedagogyQueryOptions());
  const client = useQueryClient();
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["pedagogy"] }),
      client.invalidateQueries({ queryKey: ["editorial-questions"] }),
      client.invalidateQueries({ queryKey: ["study-sessions"] }),
      client.invalidateQueries({ queryKey: ["edital-progress"] }),
      client.invalidateQueries({ queryKey: ["profile"] }),
    ]);
  }
  async function act(action: () => Promise<unknown>, message?: string) {
    try {
      await action();
      await refresh();
      if (message) toast.success(message);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
      return false;
    }
  }
  return { data, refresh, act };
}
export function StudyHeader({
  title,
  active,
  children,
  mobileNavOpen,
}: {
  title: string;
  active: string;
  children?: ReactNode;
  mobileNavOpen?: boolean;
}) {
  return (
    <header className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-tabular text-[13px] font-semibold tracking-wide text-primary">SEU ESTUDO · PRF</p>
          <h1 className="mt-2 text-3xl font-bold">{title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
      <nav
        id="study-navigation"
        className={`${mobileNavOpen === undefined || mobileNavOpen ? "flex" : "hidden md:flex"} gap-1 overflow-x-auto border-b border-border pb-2 [&>*]:shrink-0`}
      >
        {[
          { to: "/questoes", label: "Questões", icon: BookOpenCheck },
          { to: "/erros", label: "Erros", icon: CircleAlert },
          { to: "/flashcards", label: "Cartões de revisão", icon: Layers },
          { to: "/revisoes", label: "Revisar", icon: RefreshCw },
        ].map((x) => (
          <Button key={x.to} asChild variant={active === x.to ? "secondary" : "ghost"} size="sm" className="shrink-0 text-[15px]">
            <Link to={x.to}>
              <x.icon />
              {x.label}
            </Link>
          </Button>
        ))}
      </nav>
    </header>
  );
}
export function StudyMetrics() {
  const { data: m, isPending, isError, refetch } = useQuery(pedagogyMetricsQueryOptions());
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 border-b border-border py-5 sm:grid-cols-4">
      {isPending ? (
        <p className="col-span-full text-xs text-muted-foreground" role="status">
          Carregando indicadores…
        </p>
      ) : isError || !m ? (
        <div className="col-span-full flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Indicadores temporariamente indisponíveis. O banco de questões continua disponível.
          </span>
          <Button type="button" variant="ghost" size="sm" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        [
          ["Respondidas", m.answered],
          ["Acertos", m.accuracy === null ? "—" : `${m.accuracy}%`],
          ["Para revisar", m.openErrors],
          ["Revisões pendentes", m.dueCards],
        ].map(([label, value]) => (
          <div key={String(label)} className="border-l-2 border-primary/30 pl-4">
            <div className="font-tabular text-2xl font-semibold">{value}</div>
            <p className="mt-1 text-sm leading-snug text-muted-foreground">{label}</p>
          </div>
        ))
      )}
    </div>
  );
}
export function EmptyStudy({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-3 py-10 text-center">
      <BookOpenCheck className="h-10 w-10 text-primary/50" />
      <h2 className="text-xl font-semibold text-balance">{title}</h2>
      <p className="max-w-md text-base leading-relaxed text-muted-foreground">{detail}</p>
      {children}
    </div>
  );
}
export function formatStudyDate(value: string) {
  return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}
