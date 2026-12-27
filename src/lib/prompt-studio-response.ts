export type PromptPlatformRecommendation = {
  name: string;
  reason: string;
  officialUrl: string;
  freeStatus: string;
  freeSource: string;
};

export type PromptStudioResult = {
  summary: string;
  prompt: string;
  negativePrompt: string;
  referenceInstructions: string;
  movement: string;
  camera: string;
  style: string;
  duration: string;
  aspectRatio: string;
  platformRecommendations: PromptPlatformRecommendation[];
  nextSteps: string[];
};

export type TokenUsage = {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cachedTokens: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function cleanJsonCandidate(value: string) {
  let candidate = value.trim();
  candidate = candidate
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .replace(/^json\s*/i, "");
  return candidate;
}

function parseJsonCandidate(value: string): unknown {
  let candidate = cleanJsonCandidate(value);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (typeof parsed === "string") {
        candidate = cleanJsonCandidate(parsed);
        continue;
      }
      return parsed;
    } catch {
      const firstBrace = candidate.indexOf("{");
      const lastBrace = candidate.lastIndexOf("}");
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        candidate = candidate.slice(firstBrace, lastBrace + 1);
        continue;
      }
      return null;
    }
  }

  return null;
}

function extractJsonStringField(value: string, key: string) {
  const match = value.match(
    new RegExp(`"${key}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`),
  );
  if (!match) return "";

  try {
    const parsed: unknown = JSON.parse(`"${match[1]}"`);
    return typeof parsed === "string" ? parsed : match[1];
  } catch {
    return match[1]
      .replace(/\\n/g, "\n")
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, "\\");
  }
}

export function parsePromptStudioResult(
  value: string,
): PromptStudioResult | null {
  const parsed = parseJsonCandidate(value);
  if (!isRecord(parsed)) return null;

  const recommendations = Array.isArray(parsed.platformRecommendations)
    ? parsed.platformRecommendations
        .filter(isRecord)
        .map((item) => ({
          name: typeof item.name === "string" ? item.name : "",
          reason: typeof item.reason === "string" ? item.reason : "",
          officialUrl:
            typeof item.officialUrl === "string" ? item.officialUrl : "",
          freeStatus:
            typeof item.freeStatus === "string"
              ? item.freeStatus
              : "não confirmado",
          freeSource:
            typeof item.freeSource === "string" ? item.freeSource : "",
        }))
        .filter((item) => item.name)
    : [];

  const prompt =
    typeof parsed.prompt === "string" ? parsed.prompt.trim() : "";
  if (!prompt) return null;

  return {
    summary:
      typeof parsed.summary === "string"
        ? parsed.summary.trim()
        : "Prompt profissional criado.",
    prompt,
    negativePrompt:
      typeof parsed.negativePrompt === "string"
        ? parsed.negativePrompt.trim()
        : "",
    referenceInstructions:
      typeof parsed.referenceInstructions === "string"
        ? parsed.referenceInstructions.trim()
        : "",
    movement:
      typeof parsed.movement === "string" ? parsed.movement.trim() : "",
    camera:
      typeof parsed.camera === "string" ? parsed.camera.trim() : "",
    style:
      typeof parsed.style === "string" ? parsed.style.trim() : "",
    duration:
      typeof parsed.duration === "string" ? parsed.duration.trim() : "",
    aspectRatio:
      typeof parsed.aspectRatio === "string"
        ? parsed.aspectRatio.trim()
        : "",
    platformRecommendations: recommendations,
    nextSteps: Array.isArray(parsed.nextSteps)
      ? parsed.nextSteps.filter(
          (item): item is string => typeof item === "string",
        )
      : [],
  };
}

export function toConversationalFallback(value: string) {
  let parsed = parseJsonCandidate(value);
  if (!isRecord(parsed)) {
    const candidate = cleanJsonCandidate(value);
    const malformedFields = ["summary", "prompt", "negativePrompt"].reduce<
      Record<string, string>
    >((fields, key) => {
      const field = extractJsonStringField(candidate, key);
      if (field) fields[key] = field;
      return fields;
    }, {});

    if (Object.keys(malformedFields).length > 0) {
      parsed = malformedFields;
    } else {
      const cleaned = candidate
        .replace(/^[\s]*[{"\[]/, "")
        .replace(/[}\]"\s]*$/, "")
        .replace(/\\n/g, "\n")
        .replace(/\\"/g, '"')
        .replace(/\\t/g, "\t")
        .trim();
      if (cleaned.length > 0) {
        return cleaned;
      }
      return "Não consegui organizar o resultado em blocos. Pode reformular o pedido?";
    }
  }
  if (!isRecord(parsed)) {
    return "Não consegui organizar o resultado em blocos. Pode reformular o pedido?";
  }

  const summary =
    typeof parsed.summary === "string" ? parsed.summary.trim() : "";
  const prompt =
    typeof parsed.prompt === "string" ? parsed.prompt.trim() : "";
  const negativePrompt =
    typeof parsed.negativePrompt === "string"
      ? parsed.negativePrompt.trim()
      : "";
  const recommendations = Array.isArray(parsed.platformRecommendations)
    ? parsed.platformRecommendations
        .filter(isRecord)
        .map((item) =>
          typeof item.name === "string" ? item.name.trim() : "",
        )
        .filter(Boolean)
    : [];

  const sections = [
    summary || "Prompt profissional criado.",
    prompt ? `Prompt pronto:\n${prompt}` : "",
    negativePrompt ? `Prompt negativo:\n${negativePrompt}` : "",
    recommendations.length
      ? `Plataformas recomendadas: ${recommendations.join(", ")}`
      : "",
  ].filter(Boolean);

  return sections.join("\n\n") || "Prompt profissional criado.";
}

export function parseTokenUsage(value: unknown): TokenUsage | null {
  if (!isRecord(value)) return null;

  const promptTokens =
    typeof value.prompt_tokens === "number"
      ? Math.max(0, value.prompt_tokens)
      : 0;
  const completionTokens =
    typeof value.completion_tokens === "number"
      ? Math.max(0, value.completion_tokens)
      : 0;
  const totalTokens =
    typeof value.total_tokens === "number"
      ? Math.max(0, value.total_tokens)
      : promptTokens + completionTokens;
  const cachedTokens =
    isRecord(value.prompt_tokens_details) &&
    typeof value.prompt_tokens_details.cached_tokens === "number"
      ? Math.max(0, value.prompt_tokens_details.cached_tokens)
      : 0;

  if (
    promptTokens === 0 &&
    completionTokens === 0 &&
    totalTokens === 0
  ) {
    return null;
  }

  return {
    promptTokens,
    completionTokens,
    totalTokens,
    cachedTokens,
  };
}
