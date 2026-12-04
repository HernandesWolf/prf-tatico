import { describe, expect, it } from "vitest";
import batch from "../../data/content/drafts/lote-001.json";
import { questionSchema } from "@/lib/pedagogy-schemas";

describe("lote de questões em rascunho", () => {
  it("segue o formato do catálogo", () => {
    for (const question of batch) expect(() => questionSchema.parse(question)).not.toThrow();
  });
});
