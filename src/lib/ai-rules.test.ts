import { describe, expect, it } from "vitest";
import {
  imageGenerationModel,
  selectFlatkeyModel,
} from "@/lib/ai-rules";

describe("Flatkey model selection", () => {
  it("uses the image generation model for direct image requests", () => {
    expect(
      selectFlatkeyModel(
        "Crie uma imagem de uma cidade futurista.",
        "gemini-3-flash-preview",
      ),
    ).toBe(imageGenerationModel);
  });

  it("uses the image generation model for plural image requests", () => {
    expect(
      selectFlatkeyModel(
        "Crie imagens de uma cidade futurista.",
        "gemini-3-flash-preview",
      ),
    ).toBe(imageGenerationModel);
  });

  it("keeps the configured model for prompt engineering requests", () => {
    expect(
      selectFlatkeyModel(
        "Crie um prompt para gerar uma imagem de uma cidade futurista.",
        "gemini-3-flash-preview",
      ),
    ).toBe("gemini-3-flash-preview");
  });

  it("keeps the configured model in advanced prompt mode", () => {
    expect(
      selectFlatkeyModel(
        "Crie uma imagem.",
        "gemini-3-flash-preview",
        true,
      ),
    ).toBe("gemini-3-flash-preview");
  });
});
