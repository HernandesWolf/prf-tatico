import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

type SourceDocument = {
  documentKind: string;
  bookletCode: string;
  versionNumber: number;
  sourceUrl: string;
  rightsStatus: string;
  rightsEvidence: string;
  storageAllowed: boolean;
};

type Registry = {
  competitions: Array<{
    examYear: number;
    documents: SourceDocument[];
  }>;
};

const registry = JSON.parse(
  readFileSync(resolve(process.cwd(), 'data/catalog/prf-historical-sources.json'), 'utf8'),
) as Registry;

describe('inventário de fontes históricas PRF', () => {
  const documents = registry.competitions.flatMap((competition) =>
    competition.documents.map((document) => ({ ...document, examYear: competition.examYear })),
  );

  it('usa apenas tipos documentais aceitos pelo banco', () => {
    const allowedKinds = new Set([
      'question_booklet',
      'answer_key_preliminary',
      'answer_key_final',
      'answer_key_rectified',
      'notice',
      'other',
    ]);

    expect(documents.length).toBeGreaterThan(0);
    for (const document of documents) {
      expect(allowedKinds.has(document.documentKind)).toBe(true);
    }
  });

  it('não cria colisões de sessão, tipo documental, caderno e versão', () => {
    const keys = documents.map(
      (document) =>
        `${document.examYear}:${document.documentKind}:${document.bookletCode}:${document.versionNumber}`,
    );

    expect(new Set(keys).size).toBe(keys.length);
  });

  it('mantém URLs oficiais e evidência de direitos sem presumir redistribuição', () => {
    for (const document of documents) {
      expect(document.sourceUrl).toMatch(/^https:\/\//);
      expect(document.rightsStatus).toBe('reference_only');
      expect(document.rightsEvidence.trim().length).toBeGreaterThan(0);
      expect(document.storageAllowed).toBe(false);
    }
  });

  it('separa prova discursiva e padrão de resposta da PRF 2021', () => {
    const prf2021 = documents.filter((document) => document.examYear === 2021);
    expect(prf2021.some((document) => document.documentKind === 'question_booklet' && document.bookletCode === 'DISCURSIVE')).toBe(true);
    expect(prf2021.some((document) => document.documentKind === 'answer_key_final' && document.bookletCode === 'DISCURSIVE')).toBe(true);
  });

  it('mantém Inglês e Espanhol como cadernos distintos', () => {
    const prf2021 = documents.filter((document) => document.examYear === 2021);
    expect(prf2021.some((document) => document.bookletCode === 'ENGLISH_1_8')).toBe(true);
    expect(prf2021.some((document) => document.bookletCode === 'SPANISH_1_8')).toBe(true);
  });
});
