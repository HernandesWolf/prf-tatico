// Leitura dos catálogos estáticos do acervo (data/catalog e data/open-data).
// Tudo aqui é determinístico e não depende do Supabase: a Biblioteca funciona
// mesmo antes de as migrations editoriais serem aplicadas.
import historicalRegistry from "../../data/catalog/prf-historical-sources.json";
import legislationRegistry from "../../data/catalog/legislation-sources.json";
import examBlueprint from "../../data/catalog/prf-2021-exam-blueprint.json";
import timelineCsv from "../../data/open-data/escuta-policial/linha-do-tempo-concurso-prf.csv?raw";
import competitionCsv from "../../data/open-data/escuta-policial/concorrencia-prf.csv?raw";
import cutoffCsv from "../../data/open-data/escuta-policial/notas-de-corte-prf-2021.csv?raw";

export type SourceDocument = {
  documentKind: string;
  purpose?: string;
  title: string;
  bookletCode: string;
  sourceUrl: string;
  verificationStatus: string;
  versionNumber: number;
  notes?: string;
};

export type ExamEdition = {
  examYear: number;
  board: string;
  applicationDate: string | null;
  officialPortalUrl: string;
  notes?: string;
  knownGaps?: string[];
  blockingReasons?: string[];
  documents: SourceDocument[];
  pending: boolean;
};

export type LegislationDocument = {
  code: string;
  title: string;
  sourceUrl: string;
  relatedDisciplines: string[];
  linkStatus: string;
};

export type BlueprintDiscipline = {
  discipline: string;
  editalBlock: string;
  itemCount: number;
  itemNumbers: number[];
  annulledEnglishOption: number;
  annulledSpanishOption: number;
};

export const OPEN_DATA_ATTRIBUTION =
  "Fonte: Escuta Policial — escutapolicial.com.br/dados (CC BY 4.0)";
export const OPEN_DATA_URL = "https://escutapolicial.com.br/dados/";

export const DOCUMENT_KIND_LABEL: Record<string, string> = {
  notice: "Edital",
  question_booklet: "Caderno de prova",
  answer_key_preliminary: "Gabarito preliminar",
  answer_key_final: "Gabarito definitivo",
  answer_key_rectified: "Gabarito retificado",
  other: "Documento complementar",
};

const KIND_ORDER = [
  "notice",
  "other",
  "question_booklet",
  "answer_key_preliminary",
  "answer_key_final",
  "answer_key_rectified",
];

export function documentKindLabel(document: Pick<SourceDocument, "documentKind" | "purpose">) {
  if (document.documentKind === "other") {
    if (document.purpose?.includes("rectification")) return "Retificação";
    if (document.purpose?.includes("reopening")) return "Reabertura";
    if (document.purpose?.includes("justifications")) return "Justificativas de gabarito";
  }
  return DOCUMENT_KIND_LABEL[document.documentKind] ?? "Documento";
}

export function sortDocuments(documents: SourceDocument[]) {
  return [...documents].sort((a, b) => {
    const kind = KIND_ORDER.indexOf(a.documentKind) - KIND_ORDER.indexOf(b.documentKind);
    if (kind !== 0) return kind;
    return a.title.localeCompare(b.title, "pt-BR");
  });
}

type RawEdition = Omit<ExamEdition, "pending">;
type RawRegistry = { competitions: RawEdition[]; pendingCompetitions?: RawEdition[] };

export function listExamEditions(registry: RawRegistry = historicalRegistry as RawRegistry) {
  const editions: ExamEdition[] = [
    ...registry.competitions.map((edition) => ({ ...edition, pending: false })),
    ...(registry.pendingCompetitions ?? []).map((edition) => ({ ...edition, pending: true })),
  ];
  return editions
    .map((edition) => ({ ...edition, documents: sortDocuments(edition.documents) }))
    .sort((a, b) => b.examYear - a.examYear);
}

export function editionLabel(edition: Pick<ExamEdition, "examYear">) {
  return edition.examYear === 2018 ? "PRF 2018/2019" : `PRF ${edition.examYear}`;
}

export function listLegislation() {
  return (legislationRegistry.documents as LegislationDocument[]).slice();
}

export function filterLegislation(
  documents: LegislationDocument[],
  term: string,
  discipline: string,
) {
  const normalized = normalize(term);
  return documents.filter((document) => {
    if (discipline !== "all" && !document.relatedDisciplines.includes(discipline)) return false;
    if (!normalized) return true;
    return normalize(`${document.title} ${document.code}`).includes(normalized);
  });
}

export function getBlueprint() {
  const disciplines = (examBlueprint.disciplines as BlueprintDiscipline[])
    .slice()
    .sort((a, b) => b.itemCount - a.itemCount);
  return {
    totalItems: examBlueprint.totalItems,
    scoringRuleSummary: examBlueprint.scoringRuleSummary,
    disciplines,
  };
}

export function formatItemRanges(numbers: number[]) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const ranges: string[] = [];
  let index = 0;
  while (index < sorted.length) {
    const start = sorted[index] as number;
    let end = start;
    while (index + 1 < sorted.length && sorted[index + 1] === end + 1) {
      index += 1;
      end = sorted[index] as number;
    }
    ranges.push(start === end ? `${start}` : `${start}–${end}`);
    index += 1;
  }
  return ranges.join(", ");
}

export function parseCsv(text: string): Array<Record<string, string>> {
  const lines = text.trim().split(/\r?\n/);
  const header = splitCsvLine(lines[0] ?? "");
  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    return Object.fromEntries(header.map((key, index) => [key, cells[index] ?? ""]));
  });
}

function splitCsvLine(line: string) {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(current);
      current = "";
    } else current += char;
  }
  cells.push(current);
  return cells;
}

export type TimelineRow = {
  ciclo: string;
  banca: string;
  edital_para_prova_dias: string;
  vagas: string;
};
export type CompetitionRow = { ciclo: string; inscritos: string; inscritos_por_vaga: string };
export type CutoffRow = {
  lista: string;
  fase: string;
  nota_minima: string;
  pontuacao_maxima_da_fase: string;
};

export function getContestStats() {
  return {
    timeline: parseCsv(timelineCsv) as TimelineRow[],
    competition: parseCsv(competitionCsv) as CompetitionRow[],
    cutoffs: parseCsv(cutoffCsv) as CutoffRow[],
  };
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}
