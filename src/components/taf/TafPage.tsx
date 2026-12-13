import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, ChevronRight, Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { OPEN_DATA_ATTRIBUTION, OPEN_DATA_URL } from "@/lib/library-catalog";
import { TAF_TESTS, tafScore, type TafSex, type TafTestId } from "@/lib/taf";
import { cn } from "@/lib/utils";

export function TafPage() {
  const [sex, setSex] = useState<TafSex>("masculino");
  const [values, setValues] = useState<Partial<Record<TafTestId, string>>>({});

  const result = useMemo(() => {
    const performances: Partial<Record<TafTestId, number | null>> = {};
    for (const test of TAF_TESTS) {
      const raw = values[test.id]?.trim().replace(",", ".");
      const parsed = raw ? Number(raw) : NaN;
      performances[test.id] = Number.isFinite(parsed) ? parsed : null;
    }
    return tafScore(sex, performances);
  }, [sex, values]);

  return (
    <div className="space-y-6">
      <header>
        <p className="font-tabular text-xs text-primary">PREPARAÇÃO FÍSICA · TAF PRF</p>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold">
          <Dumbbell className="h-7 w-7 text-primary" /> Teste de Aptidão Física
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Calculadora de pontuação dos 5 testes a partir da tabela de dados abertos do acervo (barra
          fixa, shuttle run, impulsão horizontal, abdominal e corrida de 12 minutos). A tabela não
          traz faixa etária: a pontuação varia por teste e sexo. Confira sempre o{" "}
          <Link
            to="/edital"
            className="font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            edital vigente
          </Link>{" "}
          antes de treinar por estes índices. Toque num teste para registrar seu desempenho.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sexo">
        {(["masculino", "feminino"] as TafSex[]).map((option) => (
          <Button
            key={option}
            type="button"
            variant={sex === option ? "default" : "outline"}
            onClick={() => setSex(option)}
            aria-pressed={sex === option}
          >
            {option === "masculino" ? "Masculino" : "Feminino"}
          </Button>
        ))}
        <div className="ml-auto text-right">
          <p className="font-tabular text-3xl font-bold text-primary">
            {result.total.toLocaleString("pt-BR")}{" "}
            <span className="text-base text-muted-foreground">/ {result.maxTotal} pts</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {result.filled} de {TAF_TESTS.length} testes preenchidos
          </p>
        </div>
      </div>

      {result.zeroTests.length > 0 && (
        <div
          className="flex items-start gap-3 border-l-2 border-destructive bg-destructive/5 p-4"
          role="alert"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div className="text-sm">
            <p>
              Zero em: <strong>{result.zeroTests.join(", ")}</strong>. Na tabela de referência,
              desempenho nessa faixa é registrado como “reprovado (zero)” naquele teste.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {result.zeroTests.map((label) => {
                const test = TAF_TESTS.find((entry) => entry.label === label);
                if (!test) return null;
                return (
                  <button
                    key={test.id}
                    type="button"
                    onClick={() => document.getElementById(`taf-${test.id}`)?.focus()}
                    aria-label={`Registrar novo desempenho em ${label}`}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-destructive/40 px-3 py-1 text-xs font-medium transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Registrar {label}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {result.perTest.map(({ test, points }) => (
          <Card key={test.id} className="transition-colors focus-within:border-primary/60">
            <CardHeader className="pb-2">
              <label htmlFor={`taf-${test.id}`} className="block cursor-pointer">
                <CardTitle className="text-base">{test.label}</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">{test.hint[sex]}</p>
              </label>
            </CardHeader>
            <CardContent className="space-y-3">
              <label className="block space-y-1.5">
                <span className="text-xs text-muted-foreground">Desempenho ({test.unit})</span>
                <Input
                  id={`taf-${test.id}`}
                  inputMode="decimal"
                  step={test.step}
                  min="0"
                  value={values[test.id] ?? ""}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, [test.id]: event.target.value }))
                  }
                  aria-label={`${test.label} — desempenho`}
                />
              </label>
              <p
                className={cn(
                  "font-tabular text-2xl font-semibold",
                  points === 0 && values[test.id] ? "text-destructive" : "text-primary",
                )}
              >
                {points.toLocaleString("pt-BR")}{" "}
                <span className="text-sm text-muted-foreground">/ 5 pts</span>
              </p>
              <table className="w-full text-xs text-muted-foreground">
                <tbody>
                  {test.thresholds[sex].map(([threshold, value]) => {
                    const current = Boolean(values[test.id]) && value === points;
                    return (
                      <tr
                        key={value}
                        aria-current={current ? "true" : undefined}
                        className={cn(
                          "border-t border-border/60",
                          current && "bg-primary/10 font-semibold text-foreground",
                        )}
                      >
                        <td className="py-1">
                          {test.direction === "higher" ? "≥" : "<"}{" "}
                          {threshold.toLocaleString("pt-BR")}
                          {current && <span className="ml-1 text-primary">· você</span>}
                        </td>
                        <td className="py-1 text-right font-tabular">
                          {value.toLocaleString("pt-BR")} pts
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        <a
          className="underline hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          href={OPEN_DATA_URL}
          target="_blank"
          rel="noreferrer"
        >
          {OPEN_DATA_ATTRIBUTION}
        </a>{" "}
        · arquivo <span className="font-tabular">taf-prf.csv</span> do acervo. Ferramenta de treino,
        sem vínculo oficial com a PRF ou com a banca.
      </p>
    </div>
  );
}
