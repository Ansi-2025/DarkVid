export type AiIntent = "ideas" | "script" | "tools";

type TopicRule = {
  terms: string[];
  referenceHeadings: string[];
};

const stopWords = new Set([
  "para",
  "como",
  "quero",
  "video",
  "videos",
  "ideia",
  "ideias",
  "criar",
  "crie",
  "sobre",
  "com",
  "uma",
  "que",
  "por",
  "mais",
  "qual",
  "meu",
  "minha",
  "me",
  "dos",
  "das",
]);

const topicRules: TopicRule[] = [
  {
    terms: ["roteiro", "roteiros", "gancho", "cena", "cenas", "narracao", "historia", "retencao", "shorts"],
    referenceHeadings: ["Planejamento do conteúdo", "Criação de roteiros com IA"],
  },
  {
    terms: ["personagem", "consistencia", "aparencia", "avatar", "identidade visual"],
    referenceHeadings: ["Marca e linhas de conteúdo", "Geração de imagens"],
  },
  {
    terms: ["imagem", "imagens", "thumbnail", "ilustracao", "visual", "geracao de imagem"],
    referenceHeadings: ["Geração de imagens"],
  },
  {
    terms: ["animacao", "movimento", "video generativo", "gerar video"],
    referenceHeadings: ["Central de créditos", "Produção com custo zero"],
  },
  {
    terms: ["voz", "audio", "tts", "narrador", "narracao"],
    referenceHeadings: ["Narração, vozes e áudio"],
  },
  {
    terms: ["edicao", "montagem", "legenda", "capcut", "davinci"],
    referenceHeadings: ["Edição e finalização"],
  },
  {
    terms: ["publicar", "publicacao", "youtube", "tiktok", "reels", "distribuicao"],
    referenceHeadings: ["Publicação e distribuição"],
  },
  {
    terms: ["preco", "precos", "credito", "creditos", "licenca", "licencas", "plano", "ferramenta", "plataforma"],
    referenceHeadings: ["Central de créditos", "Monetização sem promessa de ganhos"],
  },
  {
    terms: ["rotina", "calendario", "semana", "lote", "agenda"],
    referenceHeadings: ["Rotina operacional semanal", "Planejamento do conteúdo"],
  },
];

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
}

function classifyIntent(prompt: string): AiIntent {
  const normalizedPrompt = normalize(prompt);
  const asksForTools = ["ferramenta", "plataforma", "recomende", "recomendar", "qual ia", "qual modelo"]
    .some((term) => normalizedPrompt.includes(normalize(term)));
  const asksForProduction = [
    "roteiro",
    "cena",
    "prompt",
    "storyboard",
    "gere uma narracao",
    "crie uma narracao",
    "escreva uma narracao",
  ]
    .some((term) => normalizedPrompt.includes(normalize(term)));

  if (asksForTools && !asksForProduction) return "tools";
  if (asksForProduction) return "script";
  return "ideas";
}

function selectReferences(prompt: string, transcription: string) {
  const normalizedPrompt = normalize(prompt);
  const promptTerms = (normalizedPrompt.match(/[a-z0-9]{4,}/g) ?? [])
    .filter((term) => !stopWords.has(term));
  const sections = transcription.split(/(?=^## )/m).filter((section) => section.startsWith("## "));

  const scoredSections = sections.map((section) => {
    const normalizedSection = normalize(section);
    const keywordScore = [...new Set(promptTerms)].reduce(
      (score, term) => score + (normalizedSection.includes(term) ? 1 : 0),
      0,
    );
    const topicScore = topicRules.reduce((score, rule) => {
      const ruleMatches = rule.terms.some((term) => normalizedPrompt.includes(normalize(term)));
      const sectionMatches = rule.referenceHeadings.some((heading) =>
        normalizedSection.includes(normalize(heading)),
      );
      return score + (ruleMatches && sectionMatches ? 4 : 0);
    }, 0);
    return { section, score: keywordScore + topicScore };
  });

  const selected = scoredSections
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 3);

  if (selected.length === 0) {
    return scoredSections
      .filter((item) =>
        ["Planejamento do conteúdo", "Criação de roteiros com IA"].some((heading) =>
          normalize(item.section).includes(normalize(heading)),
        ),
      )
      .slice(0, 2)
      .map((item) => item.section.slice(0, 1800))
      .join("\n\n");
  }

  return selected
    .map(({ section }) => section.slice(0, 1800))
    .join("\n\n");
}

export function buildAiRules(prompt: string, transcription: string) {
  const intent = classifyIntent(prompt);
  const intentGuidance: Record<AiIntent, { maxTokens: number; instructions: string }> = {
    ideas: {
      maxTokens: 700,
      instructions: "O usuário pediu uma ideia ou fez uma solicitação ampla. Dê no máximo 3 ideias breves com um gancho cada; não escreva roteiro completo nem prompts detalhados sem pedido explícito.",
    },
    script: {
      maxTokens: 1800,
      instructions: "O usuário pediu produção. Entregue somente as partes solicitadas; para roteiro, use até 5 cenas com visual e narração concisos. Inclua prompts de geração ou ferramentas apenas se forem pedidos ou necessários.",
    },
    tools: {
      maxTokens: 650,
      instructions: "O usuário pediu recomendação de ferramentas. Indique no máximo 3 opções, explique brevemente o encaixe e sinalize que disponibilidade, preço, créditos e licenças atuais precisam ser confirmados. Não gere roteiro se não foi pedido.",
    },
  };
  const rules = intentGuidance[intent];

  return {
    intent,
    maxTokens: rules.maxTokens,
    instructions: rules.instructions,
    referenceContext: selectReferences(prompt, transcription),
  };
}

export function trimChatHistory(value: unknown): Array<{ role: "user" | "assistant"; content: string }> {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (message): message is { role: "user" | "assistant"; content: string } =>
        typeof message === "object" &&
        message !== null &&
        "role" in message &&
        "content" in message &&
        ((message as { role: unknown }).role === "user" ||
          (message as { role: unknown }).role === "assistant") &&
        typeof (message as { content: unknown }).content === "string",
    )
    .slice(-4)
    .map((message) => ({
      role: message.role,
      content: message.content.slice(0, 1200),
    }));
}
