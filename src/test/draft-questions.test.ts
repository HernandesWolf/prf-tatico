import { describe, expect, it } from "vitest";
import batch1 from "../../data/content/drafts/lote-001.json";
import batch2 from "../../data/content/drafts/lote-002-ctb.json";
import { questionSchema } from "@/lib/pedagogy-schemas";

describe("lote de questões em rascunho", () => {
  it("segue o formato do catálogo", () => {
    for (const question of [...batch1, ...batch2])
      expect(() => questionSchema.parse(question)).not.toThrow();
  });
});
