import type {
  PromptStudioResult,
  TokenUsage,
} from "@/lib/prompt-studio-response";

export type StoredChatMessage = {
  role: "user" | "assistant";
  content: string;
  structured?: PromptStudioResult;
  usage?: TokenUsage;
};

const MAX_STORED_MESSAGES = 12;

function storageKey(userId: string) {
  return `feranix-ai-chat:${userId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPromptStudioResult(value: unknown): value is PromptStudioResult {
  return (
    isRecord(value) &&
    typeof value.summary === "string" &&
    typeof value.prompt === "string" &&
    Array.isArray(value.platformRecommendations)
  );
}

function isTokenUsage(value: unknown): value is TokenUsage {
  return (
    isRecord(value) &&
    typeof value.promptTokens === "number" &&
    typeof value.completionTokens === "number" &&
    typeof value.totalTokens === "number" &&
    typeof value.cachedTokens === "number"
  );
}

function isStoredChatMessage(value: unknown): value is StoredChatMessage {
  if (
    !isRecord(value) ||
    (value.role !== "user" && value.role !== "assistant") ||
    typeof value.content !== "string"
  ) {
    return false;
  }
  if (value.structured !== undefined && !isPromptStudioResult(value.structured)) {
    return false;
  }
  if (value.usage !== undefined && !isTokenUsage(value.usage)) {
    return false;
  }
  return true;
}

export function serializeChatHistory(messages: StoredChatMessage[]) {
  return JSON.stringify(
    messages
      .slice(-MAX_STORED_MESSAGES)
      .map(({ role, content, structured, usage }) => ({
        role,
        content,
        structured,
        usage,
      })),
  );
}

export function deserializeChatHistory(value: string): StoredChatMessage[] {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) {
    throw new Error("O histórico salvo possui formato inválido.");
  }
  return parsed
    .filter(isStoredChatMessage)
    .slice(-MAX_STORED_MESSAGES)
    .map(({ role, content, structured, usage }) => ({
      role,
      content,
      structured,
      usage,
    }));
}

export function loadChatHistory(userId: string): StoredChatMessage[] {
  const raw = window.localStorage.getItem(storageKey(userId));
  if (!raw) return [];
  try {
    return deserializeChatHistory(raw);
  } catch {
    window.localStorage.removeItem(storageKey(userId));
    throw new Error("Não foi possível restaurar o histórico recente.");
  }
}

export function saveChatHistory(
  userId: string,
  messages: StoredChatMessage[],
) {
  window.localStorage.setItem(
    storageKey(userId),
    serializeChatHistory(messages),
  );
}

export function clearChatHistory(userId: string) {
  window.localStorage.removeItem(storageKey(userId));
}
