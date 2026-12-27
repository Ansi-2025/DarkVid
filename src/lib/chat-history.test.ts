import { describe, expect, it } from "vitest";
import {
  deserializeChatHistory,
  serializeChatHistory,
} from "@/lib/chat-history";

describe("chat history", () => {
  it("stores only the latest 12 messages", () => {
    const messages = Array.from({ length: 15 }, (_, index) => ({
      role: "user" as const,
      content: `Mensagem ${index + 1}`,
    }));
    const restored = deserializeChatHistory(serializeChatHistory(messages));

    expect(restored).toHaveLength(12);
    expect(restored[0]?.content).toBe("Mensagem 4");
    expect(restored[11]?.content).toBe("Mensagem 15");
  });

  it("preserves structured results and token usage", () => {
    const structured = {
      summary: "Prompt criado.",
      prompt: "A detailed prompt.",
      negativePrompt: "",
      referenceInstructions: "",
      movement: "",
      camera: "",
      style: "",
      duration: "",
      aspectRatio: "",
      platformRecommendations: [],
      nextSteps: [],
    };
    const restored = deserializeChatHistory(
      serializeChatHistory([
        {
          role: "assistant",
          content: "Prompt criado.",
          structured,
          usage: {
            promptTokens: 10,
            completionTokens: 20,
            totalTokens: 30,
            cachedTokens: 2,
          },
        },
      ]),
    );

    expect(restored[0]?.structured?.prompt).toBe("A detailed prompt.");
    expect(restored[0]?.usage?.totalTokens).toBe(30);
  });

  it("rejects invalid persisted content", () => {
    expect(() =>
      deserializeChatHistory(JSON.stringify([{ role: "assistant" }])),
    ).not.toThrow();
    expect(deserializeChatHistory(JSON.stringify([{ role: "assistant" }]))).toEqual([]);
  });
});
