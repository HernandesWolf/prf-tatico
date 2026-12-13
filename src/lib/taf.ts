// Pontuação do TAF PRF a partir de data/open-data/escuta-policial/taf-prf.csv
// (Escuta Policial, CC BY 4.0). O CSV não traz faixa etária: a pontuação
// varia apenas por teste e sexo. Nenhum índice fora da tabela é inventado;
// os limiares abaixo transcrevem as faixas do CSV e são conferidos em teste
// contra o próprio arquivo.
export type TafSex = "masculino" | "feminino";
export type TafTestId = "barra" | "shuttle" | "impulsao" | "abdominal" | "corrida";

export interface TafTest {
  id: TafTestId;
  label: string;
  unit: string;
  hint: Record<TafSex, string>;
  step: string;
  /** "higher": desempenho maior pontua mais. "lower": tempo menor pontua mais. */
  direction: "higher" | "lower";
  /** Limiares [desempenho mínimo (ou máximo, se lower), pontos], do menor ponto ao maior. */
  thresholds: Record<TafSex, Array<[number, number]>>;
}

export const TAF_TESTS: TafTest[] = [
  {
    id: "barra",
    label: "Flexão em barra fixa",
    unit: "repetições (masc.) / segundos em suspensão (fem.)",
    hint: {
      masculino: "Repetições completas. Abaixo de 3 = zero.",
      feminino: "Segundos em suspensão isométrica. Abaixo de 10s = zero.",
    },
    step: "1",
    direction: "higher",
    thresholds: {
      masculino: [
        [3, 2],
        [4, 2.5],
        [5, 3],
        [6, 3.5],
        [7, 4],
        [8, 4.5],
        [9, 5],
      ],
      feminino: [
        [10, 2],
        [13, 2.5],
        [16, 3],
        [19, 3.5],
        [22, 4],
        [25, 4.5],
        [28, 5],
      ],
    },
  },
  {
    id: "shuttle",
    label: "Shuttle run (ir e vir, 9,14 m)",
    unit: "segundos",
    hint: {
      masculino: "Tempo em segundos. 14s ou mais = zero.",
      feminino: "Tempo em segundos. 16s ou mais = zero.",
    },
    step: "0.01",
    direction: "lower",
    // Para "lower", o limiar é o teto exclusivo da faixa: tempo < limiar pontua.
    thresholds: {
      masculino: [
        [14, 2],
        [13.5, 2.5],
        [13, 3],
        [12.5, 3.5],
        [12, 4],
        [11.5, 4.5],
        [11, 5],
      ],
      feminino: [
        [16, 2],
        [15.5, 2.5],
        [15, 3],
        [14.5, 3.5],
        [14, 4],
        [13.5, 4.5],
        [13, 5],
      ],
    },
  },
  {
    id: "impulsao",
    label: "Impulsão horizontal",
    unit: "metros",
    hint: {
      masculino: "Distância em metros. Até 2,00 m = zero.",
      feminino: "Distância em metros. Até 1,60 m = zero.",
    },
    step: "0.01",
    direction: "higher",
    thresholds: {
      masculino: [
        [2.01, 2],
        [2.06, 2.5],
        [2.11, 3],
        [2.16, 3.5],
        [2.21, 4],
        [2.26, 4.5],
        [2.31, 5],
      ],
      feminino: [
        [1.61, 2],
        [1.66, 2.5],
        [1.71, 3],
        [1.76, 3.5],
        [1.81, 4],
        [1.86, 4.5],
        [1.91, 5],
      ],
    },
  },
  {
    id: "abdominal",
    label: "Flexão abdominal (1 minuto)",
    unit: "repetições",
    hint: {
      masculino: "Repetições em 1 minuto. Abaixo de 35 = zero.",
      feminino: "Repetições em 1 minuto. Abaixo de 28 = zero.",
    },
    step: "1",
    direction: "higher",
    thresholds: {
      masculino: [
        [35, 2],
        [39, 2.5],
        [43, 3],
        [47, 3.5],
        [51, 4],
        [55, 4.5],
        [59, 5],
      ],
      feminino: [
        [28, 2],
        [31, 2.5],
        [34, 3],
        [37, 3.5],
        [40, 4],
        [43, 4.5],
        [46, 5],
      ],
    },
  },
  {
    id: "corrida",
    label: "Corrida de 12 minutos",
    unit: "metros",
    hint: {
      masculino: "Distância em metros. Até 2.300 m = zero.",
      feminino: "Distância em metros. Até 2.000 m = zero.",
    },
    step: "1",
    direction: "higher",
    thresholds: {
      masculino: [
        [2301, 2],
        [2401, 2.5],
        [2501, 3],
        [2601, 3.5],
        [2701, 4],
        [2801, 4.5],
        [2901, 5],
      ],
      feminino: [
        [2001, 2],
        [2101, 2.5],
        [2201, 3],
        [2301, 3.5],
        [2401, 4],
        [2501, 4.5],
        [2601, 5],
      ],
    },
  },
];

export function tafPoints(test: TafTest, sex: TafSex, performance: number): number {
  if (!Number.isFinite(performance) || performance < 0) return 0;
  let points = 0;
  for (const [threshold, value] of test.thresholds[sex]) {
    const met = test.direction === "higher" ? performance >= threshold : performance < threshold;
    if (met) points = Math.max(points, value);
  }
  return points;
}

export interface TafResult {
  perTest: Array<{ test: TafTest; performance: number | null; points: number }>;
  total: number;
  maxTotal: number;
  zeroTests: string[];
  filled: number;
}

export function tafScore(
  sex: TafSex,
  performances: Partial<Record<TafTestId, number | null>>,
): TafResult {
  const perTest = TAF_TESTS.map((test) => {
    const performance = performances[test.id] ?? null;
    return {
      test,
      performance,
      points: performance === null ? 0 : tafPoints(test, sex, performance),
    };
  });
  return {
    perTest,
    total: perTest.reduce((sum, entry) => sum + entry.points, 0),
    maxTotal: TAF_TESTS.length * 5,
    zeroTests: perTest
      .filter((entry) => entry.performance !== null && entry.points === 0)
      .map((entry) => entry.test.label),
    filled: perTest.filter((entry) => entry.performance !== null).length,
  };
}
