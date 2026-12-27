export type AiIntent = "ideas" | "script" | "tools";
export const imageGenerationModel = "gemini-2.5-flash-image";
export type PromptGenerationType =
  | "image"
  | "text_to_video"
  | "image_to_video"
  | "continuity"
  | "narration"
  | "audio"
  | "editing"
  | "thumbnail";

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

export function selectFlatkeyModel(
  prompt: string,
  configuredModel: string,
  promptMode = false,
) {
  if (promptMode) return configuredModel;

  const normalizedPrompt = normalize(prompt);
  const asksForImageCreation = [
    "crie uma imagem",
    "criar uma imagem",
    "crie imagens",
    "criar imagens",
    "gere uma imagem",
    "gerar uma imagem",
    "gere imagens",
    "gerar imagens",
    "crie uma foto",
    "criar uma foto",
    "gere uma foto",
    "gerar uma foto",
    "crie uma ilustracao",
    "criar uma ilustracao",
    "gere uma ilustracao",
    "gerar uma ilustracao",
    "desenhe",
    "desenhar",
    "faça uma imagem",
    "faca uma imagem",
  ].some((term) => normalizedPrompt.includes(normalize(term)));
  const asksForPromptInstead =
    normalizedPrompt.includes("prompt") ||
    normalizedPrompt.includes("instru") ||
    normalizedPrompt.includes("analise") ||
    normalizedPrompt.includes("analise");

  return asksForImageCreation && !asksForPromptInstead
    ? imageGenerationModel
    : configuredModel;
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
      maxTokens: 1800,
      instructions: "O usuário pediu uma ideia ou fez uma solicitação ampla. Transforme a solicitação em um prompt profissional para uma plataforma externa. Explique a intenção em português, mas mantenha o prompt principal pronto para copiar. Não gere mídia.",
    },
    script: {
      maxTokens: 1800,
      instructions: "O usuário pediu um prompt para uma criação audiovisual. Não escreva roteiro completo. Produza o prompt principal, detalhes de movimento, câmera, estilo, iluminação, duração, proporção e restrições quando aplicáveis.",
    },
    tools: {
      maxTokens: 1800,
      instructions: "O usuário pediu recomendação de ferramentas. Recomende somente plataformas presentes no catálogo fornecido. Explique o encaixe, indique o link oficial e marque plano gratuito, créditos e limitações como não confirmados quando não houver fonte.",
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

export function buildPromptGenerationInstructions(
  promptType: PromptGenerationType,
  toolName: string,
) {
  const promptTypeInstructions: Record<PromptGenerationType, string> = {
    image:
      "Produza prompts de geração de imagens com personagem, cenário, iluminação, enquadramento, perspectiva, composição, consistência visual e elementos indesejados.",
    text_to_video:
      "Produza prompts Text-to-Video com ação, movimento, câmera, ambiente, velocidade, continuidade e restrições visuais.",
    image_to_video:
      "Produza prompts Image-to-Video com movimento principal, movimento de câmera, ação secundária, ambiente, velocidade, continuidade e preservação da imagem inicial.",
    continuity:
      "Produza prompts de continuidade visual com identidade do personagem, aparência, roupa, iluminação, cenário, câmera e diferenças que devem ser evitadas.",
    narration:
      "Produza instruções de narração com interpretação, velocidade, entonação, pausas, emoção e pronúncia.",
    audio:
      "Produza instruções para trilha e efeitos sonoros com intenção emocional, entradas, saídas, ritmo e separação de camadas.",
    editing:
      "Produza instruções de edição com organização das cenas, ritmo, transições, legendas, efeitos sonoros, trilha e exportação.",
    thumbnail:
      "Produza prompts de thumbnails com assunto principal, composição, contraste, texto curto, expressão, cenário e legibilidade.",
  };

  return {
    maxTokens: 2400,
    instructions: [
      "Você é o engenheiro de prompts do FERANIX DARK VIDEOS.",
      `Ferramenta escolhida: ${toolName}.`,
      promptTypeInstructions[promptType],
      "Use o roteiro existente e o storyboard como fonte principal. Não recrie nem substitua o roteiro.",
      "Adapte a resposta às características técnicas confirmadas da ferramenta. Nunca invente parâmetros, recursos, limites, formatos, resoluções ou durações.",
      "Quando uma informação estiver marcada como não confirmada ou não existir na documentação recuperada, escreva 'NÃO CONFIRMADO' e não presuma o valor.",
      "Entregue uma estrutura prática, pronta para copiar, separada por blocos. Inclua variáveis necessárias, restrições e uma versão curta quando fizer sentido.",
      "Não inclua preços, créditos, licenças ou disponibilidade atual sem fonte confirmada.",
    ].join("\n"),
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
