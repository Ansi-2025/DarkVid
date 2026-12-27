import { describe, expect, it } from "vitest";
import {
  parsePromptStudioResult,
  parseTokenUsage,
  toConversationalFallback,
} from "@/lib/prompt-studio-response";

describe("prompt studio response parsing", () => {
  it("parses a direct structured response", () => {
    const parsed = parsePromptStudioResult(
      JSON.stringify({
        summary: "Prompt criado.",
        prompt: "A cinematic scene.",
        negativePrompt: "blur",
        platformRecommendations: [
          {
            name: "Kling AI",
            reason: "Compatível",
            officialUrl: "https://klingai.com",
            freeStatus: "não confirmado",
            freeSource: "",
          },
        ],
      }),
    );

    expect(parsed?.prompt).toBe("A cinematic scene.");
    expect(parsed?.platformRecommendations[0]?.name).toBe("Kling AI");
  });

  it("parses JSON wrapped in code fences and escaped as a string", () => {
    const object = JSON.stringify({
      summary: "Sugestão criada.",
      prompt: "A detailed prompt.",
      platformRecommendations: [],
    });
    const escaped = JSON.stringify(object);
    const parsed = parsePromptStudioResult(`\`\`\`json\n${escaped}\n\`\`\``);

    expect(parsed?.summary).toBe("Sugestão criada.");
    expect(parsed?.prompt).toBe("A detailed prompt.");
  });

  it("creates conversational text instead of exposing raw JSON", () => {
    const raw = JSON.stringify({
      summary: "Sugestão criada.",
      prompt: "A detailed prompt.",
      negativePrompt: "blur",
      platformRecommendations: [{ name: "Kling AI" }],
    });

    const fallback = toConversationalFallback(JSON.stringify(raw));

    expect(fallback).toContain("Sugestão criada.");
    expect(fallback).toContain("Prompt pronto:");
    expect(fallback).toContain("Kling AI");
    expect(fallback).not.toContain('\\"summary\\"');
  });

  it("returns readable text when the model sends plain text", () => {
    const fallback = toConversationalFallback(
      "Use uma câmera frontal, luz suave e preserve a identidade do personagem.",
    );

    expect(fallback).toBe(
      "Use uma câmera frontal, luz suave e preserve a identidade do personagem.",
    );
    expect(fallback).not.toContain("Peça uma nova versão");
  });

  it("cleans escaped JSON-like text when parsing fails", () => {
    const fallback = toConversationalFallback(
      '{"summary":"Prompt criado.","prompt":"A cinematic scene."',
    );

    expect(fallback).toContain("Prompt criado.");
    expect(fallback).toContain("Prompt pronto:");
    expect(fallback).toContain("A cinematic scene.");
    expect(fallback).not.toContain('"summary"');
    expect(fallback).not.toContain('\\"');
  });

  it("normalizes Flatkey token usage", () => {
    expect(
      parseTokenUsage({
        prompt_tokens: 7,
        completion_tokens: 16,
        total_tokens: 23,
        prompt_tokens_details: { cached_tokens: 3 },
      }),
    ).toEqual({
      promptTokens: 7,
      completionTokens: 16,
      totalTokens: 23,
      cachedTokens: 3,
    });
  });
});
