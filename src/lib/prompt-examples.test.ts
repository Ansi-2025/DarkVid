import { describe, expect, it } from "vitest";
import {
  promptExampleCategories,
  promptExamples,
  serializePromptExample,
} from "@/lib/prompt-examples";

describe("official prompt examples", () => {
  it("contains 20 examples across the four requested categories", () => {
    expect(promptExamples).toHaveLength(20);
    expect(
      new Set(promptExamples.map((example) => example.category)),
    ).toEqual(
      new Set([
        "Geração de vídeos",
        "Geração de imagens",
        "Áudio e música",
        "Análise e consistência visual",
      ]),
    );
  });

  it("has complete required content for each example", () => {
    for (const example of promptExamples) {
      expect(example.title.trim()).not.toBe("");
      expect(example.description.trim()).not.toBe("");
      expect(example.objective.trim()).not.toBe("");
      expect(example.prompt.trim()).not.toBe("");
      expect(example.referenceImages.trim()).not.toBe("");
      expect(example.settings.trim()).not.toBe("");
      expect(example.notes.trim()).not.toBe("");
      expect(example.toolStatus).toBe("Validação oficial pendente");
    }
  });

  it("serializes an example for the personal prompts table", () => {
    const serialized = serializePromptExample(promptExamples[0]);
    expect(serialized).toContain("PROMPT:");
    expect(serialized).toContain("Configurações sugeridas:");
    expect(serialized).toContain("OBSERVAÇÕES:");
  });

  it("provides a filter option for every official category", () => {
    expect(promptExampleCategories).toEqual([
      "Todas",
      "Geração de vídeos",
      "Geração de imagens",
      "Áudio e música",
      "Análise e consistência visual",
    ]);
  });
});
