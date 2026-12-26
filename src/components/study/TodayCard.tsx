import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SESSION_SIZE } from "@/lib/study-session";
import { useDailyStudy } from "@/lib/use-daily-study";

/** A ação principal do Início. */
export function TodayCard({ needsPlan }: { needsPlan: boolean }) {
  const { subject, hasHistory, doneToday } = useDailyStudy();
  const label = !hasHistory
    ? `Fazer minhas ${SESSION_SIZE} primeiras questões`
    : doneToday
      ? `Fazer mais ${SESSION_SIZE}`
      : "Estudar agora";

  return (
    <section
      aria-label="Seu estudo de hoje"
      className="rounded-2xl border border-primary/25 bg-primary/[0.03] p-5 sm:p-8"
    >
      <p className="text-sm font-semibold text-muted-foreground">
        {doneToday ? "Hoje você já estudou ✓" : "Seu estudo de hoje"}
      </p>
      <h2 className="font-display mt-2 text-2xl font-semibold break-words">{subject}</h2>
      <p className="mt-2 text-base text-muted-foreground">
        Explicação curta e {SESSION_SIZE} questões comentadas.
      </p>
      <Button
        asChild
        size="lg"
        className="mt-5 h-auto min-h-14 w-full whitespace-normal py-3 text-lg font-bold sm:w-auto sm:px-10"
      >
        <Link to="/estudar">
          {label}
          <ArrowRight className="ml-2 h-5 w-5" />
        </Link>
      </Button>
      {needsPlan && (
        <p className="mt-4 text-sm">
          <Link to="/onboarding" className="text-muted-foreground underline">
            Quero montar meu plano primeiro
          </Link>
        </p>
      )}
    </section>
  );
}
