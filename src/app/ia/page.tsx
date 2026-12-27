"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  Copy,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  Library,
  LoaderCircle,
  MessageSquareText,
  Paperclip,
  Pencil,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { withTimeout } from "@/lib/with-timeout";
import type {
  PromptStudioResult,
  TokenUsage,
} from "@/lib/prompt-studio-response";
import {
  clearChatHistory,
  loadChatHistory,
  saveChatHistory,
} from "@/lib/chat-history";
import { promptExamples } from "@/lib/prompt-examples";
import {
  appendSceneShortcut,
  sceneShortcuts,
  type SceneShortcutGroup,
} from "@/lib/scene-shortcuts";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  structured?: PromptStudioResult;
  attachments?: string[];
  usage?: TokenUsage;
  referenceAssetIds?: string[];
  previewImageUrl?: string;
  previewLoading?: boolean;
  previewDismissed?: boolean;
};
type Option = { id: string; name: string };
type ProjectOption = Option & {
  channel_id: string | null;
  character_id: string | null;
};
type ScriptOption = {
  id: string;
  title: string | null;
  approved: boolean;
};
type ToolOption = Option & {
  category: string;
};
type PersonalPromptOption = Option & {
  content: string;
};
type SavedImage = {
  id: string;
  name: string;
  mime_type: string | null;
  storage_bucket: string;
  storage_path: string;
  signedUrl?: string;
};
type LocalImage = {
  id: string;
  name: string;
  dataUrl: string;
  assetId: string;
};
type IntegrationStatus = {
  configured: boolean;
  model: string;
  referencesAvailable: boolean;
};

const starters = [
  "Quero criar um vídeo de suspense de 60 segundos sobre uma cidade abandonada.",
  "Recomende ferramentas para transformar minhas imagens em um vídeo curto.",
  "Crie uma estratégia de produção para este projeto e organize os prompts por cena.",
];

function UsageBadge({ usage }: { usage: TokenUsage }) {
  return (
    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-white/8 pt-3 text-[10px] text-[#7D8694]">
      <span>Consumo desta fala</span>
      <span>Entrada: {usage.promptTokens} tokens</span>
      <span>Saída: {usage.completionTokens} tokens</span>
      <span>Total: {usage.totalTokens} tokens</span>
      {usage.cachedTokens > 0 && (
        <span>Cache: {usage.cachedTokens} tokens</span>
      )}
    </div>
  );
}

function PromptResultCard({
  result,
  onCopy,
  onEdit,
  onNewVersion,
  onSave,
  onPreview,
  onDismissPreview,
  previewImageUrl,
  previewLoading,
  previewDismissed,
}: {
  result: PromptStudioResult;
  onCopy: () => void;
  onEdit: () => void;
  onNewVersion: () => void;
  onSave: () => void;
  onPreview: () => void;
  onDismissPreview: () => void;
  previewImageUrl?: string;
  previewLoading?: boolean;
  previewDismissed?: boolean;
}) {
  const details = [
    ["Movimento", result.movement],
    ["Câmera", result.camera],
    ["Estilo", result.style],
    ["Duração", result.duration],
    ["Proporção", result.aspectRatio],
  ].filter(([, value]) => value);

  return (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-[#E4E7EC]">{result.summary}</p>

      <section className="rounded-xl border border-[#9B6DFF]/25 bg-[#111419] p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B59AFF]">
            Prompt principal
          </h3>
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-1.5 text-xs text-[#A1A8B3] hover:text-white"
          >
            <Copy size={13} /> Copiar
          </button>
        </div>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#F3F4F6]">
          {result.prompt}
        </p>
      </section>

      {details.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl border border-white/8 bg-[#181C23] px-3 py-2"
            >
              <p className="text-[10px] uppercase tracking-[0.12em] text-[#7D8694]">
                {label}
              </p>
              <p className="mt-1 text-xs leading-5 text-[#D8DCE3]">{value}</p>
            </div>
          ))}
        </div>
      )}

      {result.negativePrompt && (
        <div className="rounded-xl border border-white/8 bg-[#181C23] px-3 py-3">
          <p className="text-[10px] uppercase tracking-[0.12em] text-[#7D8694]">
            Prompt negativo
          </p>
          <p className="mt-1 text-xs leading-5 text-[#D8DCE3]">
            {result.negativePrompt}
          </p>
        </div>
      )}

      {result.referenceInstructions && (
        <div className="rounded-xl border border-[#398BFF]/20 bg-[#398BFF]/[0.06] px-3 py-3">
          <p className="text-[10px] uppercase tracking-[0.12em] text-[#64A3FF]">
            Como usar as referências
          </p>
          <p className="mt-1 text-xs leading-5 text-[#D8DCE3]">
            {result.referenceInstructions}
          </p>
        </div>
      )}

      {result.platformRecommendations.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold text-[#D8DCE3]">
            Plataformas recomendadas
          </h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {result.platformRecommendations.map((platform) => (
              <article
                key={`${platform.name}-${platform.officialUrl}`}
                className="rounded-xl border border-white/8 bg-[#181C23] p-3"
              >
                <p className="text-sm font-semibold text-[#F3F4F6]">
                  {platform.name}
                </p>
                <p className="mt-1 text-xs leading-5 text-[#A1A8B3]">
                  {platform.reason}
                </p>
                <p className="mt-2 text-[10px] text-[#F8C15B]">
                  Plano gratuito: {platform.freeStatus}
                </p>
                {platform.freeSource && (
                  <p className="mt-1 break-all text-[10px] text-[#7D8694]">
                    Fonte: {platform.freeSource}
                  </p>
                )}
                {platform.officialUrl && (
                  <a
                    href={platform.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#64A3FF] hover:underline"
                  >
                    Abrir plataforma <ExternalLink size={12} />
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {result.nextSteps.length > 0 && (
        <div className="rounded-xl border border-white/8 bg-[#181C23] px-3 py-3">
          <p className="text-[10px] uppercase tracking-[0.12em] text-[#7D8694]">
            Próximos passos
          </p>
          <ul className="mt-2 space-y-1 text-xs leading-5 text-[#D8DCE3]">
            {result.nextSteps.map((step) => (
              <li key={step}>• {step}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-[#C9CDD5] hover:bg-white/[0.04]"
        >
          <Pencil size={14} /> Editar
        </button>
        <button
          type="button"
          onClick={onNewVersion}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-[#C9CDD5] hover:bg-white/[0.04]"
        >
          <RefreshCw size={14} /> Nova versão
        </button>
        <button
          type="button"
          onClick={onSave}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#9B6DFF] px-3 text-xs font-semibold text-white"
        >
          <Save size={14} /> Salvar
        </button>
      </div>

      {!previewDismissed && !previewImageUrl && (
        <div className="rounded-xl border border-[#398BFF]/20 bg-[#398BFF]/[0.06] px-4 py-3">
          <p className="text-xs leading-5 text-[#D8DCE3]">
            Quer ver uma imagem de exemplo de como o resultado pode ficar com este prompt e suas referências?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onPreview}
              disabled={previewLoading}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#398BFF] px-3 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {previewLoading ? "Gerando exemplo..." : "Ver imagem de exemplo"}
            </button>
            <button
              type="button"
              onClick={onDismissPreview}
              disabled={previewLoading}
              className="h-9 rounded-lg border border-white/10 px-3 text-xs text-[#C9CDD5] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Não agora
            </button>
          </div>
        </div>
      )}

      {previewImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewImageUrl}
          alt="Imagem de exemplo gerada com o prompt e referências"
          className="max-h-[520px] w-full rounded-xl border border-white/10 object-contain"
        />
      )}
    </div>
  );
}

export default function AiStudioPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatUserId, setChatUserId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [localImages, setLocalImages] = useState<LocalImage[]>([]);
  const [savedImages, setSavedImages] = useState<SavedImage[]>([]);
  const [selectedSavedIds, setSelectedSavedIds] = useState<string[]>([]);
  const [referencePanelOpen, setReferencePanelOpen] = useState(false);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [characters, setCharacters] = useState<Option[]>([]);
  const [tools, setTools] = useState<ToolOption[]>([]);
  const [personalPrompts, setPersonalPrompts] = useState<
    PersonalPromptOption[]
  >([]);
  const [scripts, setScripts] = useState<ScriptOption[]>([]);
  const [projectId, setProjectId] = useState("");
  const [channelId, setChannelId] = useState("");
  const [characterId, setCharacterId] = useState("");
  const [toolId, setToolId] = useState("");
  const [scriptId, setScriptId] = useState("");
  const [mode, setMode] = useState<"chat" | "prompt_generation">("chat");
  const [promptType, setPromptType] = useState("");
  const [integration, setIntegration] = useState<IntegrationStatus | null>(null);
  const [loadingContext, setLoadingContext] = useState(true);
  const [loadingScripts, setLoadingScripts] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadContext = useCallback(async () => {
    setLoadingContext(true);
    setError("");

    try {
      const statusResponse = await withTimeout(
        fetch("/api/ai", { cache: "no-store" }),
        "Verificação da integração de IA",
      );
      if (!statusResponse.ok) throw new Error("Não foi possível verificar a configuração da IA.");
      const status = (await statusResponse.json()) as IntegrationStatus;
      setIntegration(status);

      const supabase = createClient();
      if (!supabase) {
        setError("Supabase não configurado. Defina as variáveis públicas e reinicie o aplicativo.");
        return;
      }

      const { data: sessionData, error: sessionError } = await withTimeout(
        supabase.auth.getSession(),
        "Verificação do login",
      );
      if (sessionError) throw new Error(sessionError.message);
      if (!sessionData.session) {
        setError("Entre na sua conta para carregar seus projetos e usar o Estúdio IA.");
        return;
      }
      setChatUserId(sessionData.session.user.id);
      try {
        setMessages(loadChatHistory(sessionData.session.user.id));
      } catch (historyError) {
        setError(
          historyError instanceof Error
            ? historyError.message
            : "Não foi possível restaurar o histórico recente.",
        );
      }

      const [
        projectResult,
        characterResult,
        toolResult,
        assetResult,
        promptResult,
      ] = await Promise.all([
        withTimeout(
          supabase.from("projects").select("id, name, channel_id, character_id").neq("status", "arquivado").order("updated_at", { ascending: false }),
          "Carregamento dos projetos",
        ),
        withTimeout(
          supabase.from("characters").select("id, name").eq("status", "ativo").order("name"),
          "Carregamento dos personagens",
        ),
        withTimeout(
          supabase.from("tools").select("id, name, category").order("name"),
          "Carregamento das ferramentas",
        ),
        withTimeout(
          supabase
            .from("assets")
            .select("id, name, mime_type, storage_bucket, storage_path")
            .like("mime_type", "image/%")
            .order("created_at", { ascending: false }),
          "Carregamento das referências visuais",
        ),
        withTimeout(
          supabase
            .from("prompts")
            .select("id, title, content")
            .order("updated_at", { ascending: false }),
          "Carregamento dos prompts pessoais",
        ),
      ]);
      const failedResult = [
        projectResult,
        characterResult,
        toolResult,
        assetResult,
        promptResult,
      ].find((result) => result.error);
      if (failedResult?.error) throw new Error(failedResult.error.message);
      setProjects((projectResult.data ?? []) as ProjectOption[]);
      setCharacters((characterResult.data ?? []) as Option[]);
      setTools((toolResult.data ?? []) as ToolOption[]);
      setPersonalPrompts(
        (promptResult.data ?? []).map((prompt) => ({
          id: prompt.id,
          name: prompt.title,
          content: prompt.content,
        })),
      );
      const assets = (assetResult.data ?? []) as SavedImage[];
      const assetsWithUrls = await Promise.all(
        assets.map(async (asset) => {
          const { data, error: signedUrlError } = await withTimeout(
            supabase.storage
              .from(asset.storage_bucket)
              .createSignedUrl(asset.storage_path, 3600),
            "Geração do link da referência",
          );
          return {
            ...asset,
            signedUrl:
              signedUrlError || !data ? undefined : data.signedUrl,
          };
        }),
      );
      setSavedImages(assetsWithUrls);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar o Estúdio IA.");
    } finally {
      setLoadingContext(false);
    }
  }, []);

  useEffect(() => {
    const timerId = window.setTimeout(() => void loadContext(), 0);
    return () => window.clearTimeout(timerId);
  }, [loadContext]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const loadScripts = useCallback(async (value: string) => {
    setScripts([]);
    setScriptId("");
    if (!value) return;
    setLoadingScripts(true);
    try {
      const supabase = createClient();
      if (!supabase) {
        setError("Supabase não configurado.");
        return;
      }
      const { data, error: scriptsError } = await withTimeout(
        supabase
          .from("scripts")
          .select("id, title, approved")
          .eq("project_id", value)
          .order("approved", { ascending: false })
          .order("updated_at", { ascending: false }),
        "Carregamento dos roteiros",
      );
      if (scriptsError) throw scriptsError;
      const options = (data ?? []) as ScriptOption[];
      setScripts(options);
      setScriptId(options[0]?.id ?? "");
    } catch (scriptsError) {
      setError(scriptsError instanceof Error ? scriptsError.message : "Não foi possível carregar os roteiros.");
    } finally {
      setLoadingScripts(false);
    }
  }, []);

  function chooseProject(value: string) {
    setProjectId(value);
    const selected = projects.find((project) => project.id === value);
    setChannelId(selected?.channel_id ?? "");
    setCharacterId(selected?.character_id ?? "");
    void loadScripts(value);
  }

  function insertPromptShortcut(value: string) {
    if (!value) return;
    const [source, id] = value.split(":", 2);
    const selected =
      source === "official"
        ? promptExamples.find((example) => example.id === id)?.prompt
        : personalPrompts.find((prompt) => prompt.id === id)?.content;
    if (!selected) return;

    setMode("chat");
    setPrompt(selected);
    window.setTimeout(() => {
      document.getElementById("idea-prompt")?.focus();
    }, 0);
  }

  function insertSceneShortcut(value: string) {
    setPrompt((current) => appendSceneShortcut(current, value));
    window.setTimeout(() => {
      document.getElementById("idea-prompt")?.focus();
    }, 0);
  }

  async function sendMessage(message = prompt) {
    const content = message.trim();
    const hasImages = localImages.length > 0 || selectedSavedIds.length > 0;
    if ((!content && !hasImages) || sending) return;
    const requestPrompt =
      content ||
      "Analise as imagens de referência e crie prompts profissionais para a criação desejada.";
    const attachmentUrls = [
      ...localImages.map((image) => image.dataUrl),
      ...savedImages
        .filter((image) => selectedSavedIds.includes(image.id))
        .map((image) => image.signedUrl)
        .filter((url): url is string => Boolean(url)),
    ];
    setError("");
    setSending(true);
    const referenceAssetIds = [
      ...selectedSavedIds,
      ...localImages.map((image) => image.assetId),
    ];
    const history = [
      ...messages,
      {
        role: "user" as const,
        content: requestPrompt,
        attachments: attachmentUrls,
        referenceAssetIds,
      },
    ];
    setMessages(history);
    setPrompt("");

    try {
      if (chatUserId) {
        saveChatHistory(chatUserId, history);
      }
      const response = await withTimeout(
        fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: requestPrompt,
            messages: messages.slice(-4),
            projectId,
            channelId,
            characterId,
            mode,
            toolId,
            promptType,
            scriptId,
            referenceAssetIds,
          }),
        }),
        "Geração da resposta",
        65000,
      );
      const result = (await response.json()) as {
        content?: string;
        structured?: PromptStudioResult | null;
        usage?: TokenUsage | null;
        error?: string;
      };
      if (!response.ok) throw new Error(result.error || "A geração não foi concluída.");
      if (!result.content) throw new Error("A IA retornou uma resposta vazia.");
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: result.content!,
          structured: result.structured ?? undefined,
          usage: result.usage ?? undefined,
          referenceAssetIds,
        },
      ]);
      if (chatUserId) {
        saveChatHistory(chatUserId, [
          ...history,
          {
            role: "assistant",
            content: result.content!,
            structured: result.structured ?? undefined,
            usage: result.usage ?? undefined,
            referenceAssetIds,
          },
        ]);
      }
      setLocalImages([]);
      setSelectedSavedIds([]);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Falha inesperada ao gerar a resposta.");
    } finally {
      setSending(false);
    }
  }

  function clearConversation() {
    setMessages([]);
    setPrompt("");
    setLocalImages([]);
    setSelectedSavedIds([]);
    setError("");
    setNotice("");
    if (chatUserId) {
      try {
        clearChatHistory(chatUserId);
      } catch (historyError) {
        setError(
          historyError instanceof Error
            ? historyError.message
            : "Não foi possível limpar o histórico recente.",
        );
      }
    }
  }

  async function generatePreviewImage(
        messageIndex: number,
        result: PromptStudioResult,
        referenceAssetIds: string[] = [],
      ) {
        setError("");
        setMessages((current) =>
          current.map((message, index) =>
            index === messageIndex
              ? { ...message, previewLoading: true }
              : message,
          ),
        );

        try {
          const response = await withTimeout(
            fetch("/api/ai", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                prompt: result.prompt,
                messages: [],
                previewImage: true,
                referenceAssetIds,
              }),
            }),
            "Geração da imagem de exemplo",
            240000,
          );
          const data = (await response.json()) as {
            imageDataUrl?: string;
            error?: string;
          };
          if (!response.ok || !data.imageDataUrl) {
            throw new Error(
              data.error || "Não foi possível gerar a imagem de exemplo.",
            );
          }
          setMessages((current) =>
            current.map((message, index) =>
              index === messageIndex
                ? {
                    ...message,
                    previewLoading: false,
                    previewImageUrl: data.imageDataUrl,
                  }
                : message,
            ),
          );
        } catch (previewError) {
          setMessages((current) =>
            current.map((message, index) =>
              index === messageIndex
                ? { ...message, previewLoading: false }
                : message,
            ),
          );
          setError(
            previewError instanceof Error
              ? previewError.message
              : "Não foi possível gerar a imagem de exemplo.",
          );
        }
  }

  function dismissPreview(messageIndex: number) {
        setMessages((current) =>
          current.map((message, index) =>
            index === messageIndex
              ? { ...message, previewDismissed: true }
              : message,
          ),
        );
  }

  async function savePrompt(result: PromptStudioResult) {
    setError("");
    setNotice("");
    try {
      const supabase = createClient();
      if (!supabase) {
        setError("Supabase não configurado.");
        return;
      }

      const { data: sessionData, error: sessionError } = await withTimeout(
        supabase.auth.getSession(),
        "Verificação do login",
      );
      if (sessionError || !sessionData.session) {
        setError(sessionError?.message || "Entre na sua conta para salvar o prompt.");
        return;
      }
      const platform = result.platformRecommendations[0];
      const { error: insertError } = await withTimeout(
        supabase.from("prompts").insert({
          owner_id: sessionData.session.user.id,
          title: result.summary.slice(0, 120),
          category: "Outro",
          content: result.prompt,
          compatible_tool: platform?.name ?? null,
          project_id: projectId || null,
          favorite: false,
          version: 1,
        }),
        "Salvamento do prompt",
      );
      if (insertError) {
        setError(insertError.message);
        return;
      }
      setNotice("Prompt salvo na biblioteca.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Não foi possível salvar o prompt.",
      );
    }
  }

  function editPrompt(result: PromptStudioResult) {
    setPrompt(result.prompt);
    window.setTimeout(() => {
      document.getElementById("idea-prompt")?.focus();
    }, 0);
  }

  function generateNewVersion(result: PromptStudioResult) {
    void sendMessage(
      `Crie uma nova versão deste prompt, mantendo o objetivo e as referências, mas alterando a abordagem visual e a composição:\n\n${result.prompt}`,
    );
  }

  async function addLocalImages(files: FileList | null) {
    if (!files) return;
    setError("");
    const selected = Array.from(files).slice(0, 4);
    const nextImages: LocalImage[] = [];
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase não configurado.");
      return;
    }
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();
    if (sessionError || !sessionData.session) {
      setError(sessionError?.message || "Entre na sua conta para anexar imagens.");
      return;
    }
    const ownerId = sessionData.session.user.id;

    for (const file of selected) {
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        setError("Envie apenas imagens PNG, JPEG ou WebP.");
        continue;
      }
      if (file.size > 8 * 1024 * 1024) {
        setError(`"${file.name}" excede o limite de 8 MB por imagem.`);
        continue;
      }

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
        reader.readAsDataURL(file);
      });
      const safeName = file.name.replace(/[^\w.-]+/g, "_");
      const objectPath = `${ownerId}/references/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from("feranix-assets")
        .upload(objectPath, file, {
          contentType: file.type,
          upsert: false,
        });
      if (uploadError) {
        setError(uploadError.message);
        continue;
      }

      const { data: asset, error: assetError } = await supabase
        .from("assets")
        .insert({
          owner_id: ownerId,
          name: file.name,
          category: "Referência visual",
          storage_bucket: "feranix-assets",
          storage_path: objectPath,
          mime_type: file.type,
          size_bytes: file.size,
        })
        .select("id")
        .single();
      if (assetError || !asset) {
        await supabase.storage.from("feranix-assets").remove([objectPath]);
        setError(assetError?.message || "Não foi possível registrar a imagem.");
        continue;
      }

      const { data: signedData } = await supabase.storage
        .from("feranix-assets")
        .createSignedUrl(objectPath, 3600);
      const savedImage: SavedImage = {
        id: asset.id,
        name: file.name,
        mime_type: file.type,
        storage_bucket: "feranix-assets",
        storage_path: objectPath,
        signedUrl: signedData?.signedUrl,
      };
      setSavedImages((current) => [savedImage, ...current]);
      nextImages.push({
        id: crypto.randomUUID(),
        name: file.name,
        dataUrl,
        assetId: asset.id,
      });
    }

    setLocalImages((current) => [...current, ...nextImages].slice(-4));
  }

  async function copyMessage(content: string, index: number) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      setError("Não foi possível copiar. Verifique a permissão de área de transferência do aplicativo.");
    }
  }

  const selectedProject = projects.find((project) => project.id === projectId);
  const promptMode = mode === "prompt_generation";

  return (
    <div className="mx-auto max-w-[1500px]">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#A88AFD]">
            <Sparkles size={14} /> AI Prompt Studio
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Assistente de prompts</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#A1A8B3]">
            Envie uma ou várias referências, explique o que deseja criar e receba prompts profissionais para usar em plataformas externas.
          </p>
        </div>
        <button
          type="button"
          onClick={clearConversation}
          disabled={sending || (!messages.length && !prompt)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#202631] px-3 text-sm text-[#C9CDD5] transition hover:bg-[#29303B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw size={15} /> Limpar conversa
        </button>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="flex h-[calc(100vh-180px)] min-h-[620px] max-h-[900px] flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#181C23]">
          <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#9B6DFF]/15 text-[#B59AFF]">
                <MessageSquareText size={17} />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Assistente de criação</h2>
                <p className="mt-1 text-xs text-[#7D8694]">
                  {integration ? `${integration.model} via Flatkey` : "Verificando integração..."}
                </p>
              </div>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${integration?.configured ? "bg-[#91C83E]/10 text-[#A6D85A]" : "bg-yellow-400/10 text-[#F8C15B]"}`}>
              {integration?.configured ? "Chave disponível" : "Configuração pendente"}
            </span>
          </div>

          <div
            ref={scrollRef}
            className="min-h-0 flex-1 space-y-4 overflow-y-scroll [scrollbar-gutter:stable] p-4 sm:p-6"
          >
            {messages.length === 0 && (
              <div className="mx-auto mt-10 max-w-2xl text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-[#9B6DFF]/20 bg-[#9B6DFF]/10 text-[#B59AFF]">
                  <Sparkles size={24} />
                </div>
                <h3 className="mt-4 text-base font-semibold">O que você quer criar?</h3>
                <p className="mt-2 text-sm leading-6 text-[#A1A8B3]">
                  Descreva o objetivo, o estilo, o movimento ou a composição. Você pode anexar referências e começar sem escolher projeto ou personagem.
                </p>
                <div className="mt-5 grid gap-2 text-left">
                  {starters.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => setPrompt(starter)}
                      className="rounded-xl border border-white/8 bg-[#202631] px-4 py-3 text-sm text-[#C9CDD5] transition hover:border-[#9B6DFF]/40 hover:bg-[#252B36]"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message, index) => (
              <article key={`${index}-${message.role}`} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[92%] rounded-2xl px-4 py-3 sm:max-w-[85%] ${message.role === "user" ? "bg-[#392B60] text-white" : "border border-white/8 bg-[#202631] text-[#E4E7EC]"}`}>
                  {message.attachments && message.attachments.length > 0 && (
                    <div className="mb-3 grid grid-cols-2 gap-2">
                      {message.attachments.map((url, attachmentIndex) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={`${url.slice(-24)}-${attachmentIndex}`}
                          src={url}
                          alt=""
                          className="h-24 w-full rounded-lg object-cover"
                        />
                      ))}
                    </div>
                  )}
                  {message.structured ? (
                    <PromptResultCard
                      result={message.structured}
                      onCopy={() => void copyMessage(message.structured!.prompt, index)}
                      onEdit={() => editPrompt(message.structured!)}
                      onNewVersion={() => generateNewVersion(message.structured!)}
                      onSave={() => void savePrompt(message.structured!)}
                      onPreview={() =>
                        void generatePreviewImage(
                          index,
                          message.structured!,
                          message.referenceAssetIds,
                        )
                      }
                      onDismissPreview={() => dismissPreview(index)}
                      previewImageUrl={message.previewImageUrl}
                      previewLoading={message.previewLoading}
                      previewDismissed={message.previewDismissed}
                    />
                  ) : (
                    <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
                  )}
                  {message.role === "assistant" && !message.structured && (
                    <button
                      type="button"
                      onClick={() => void copyMessage(message.content, index)}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#A1A8B3] hover:text-white"
                    >
                      {copiedIndex === index ? <Check size={13} /> : <Copy size={13} />}
                      {copiedIndex === index ? "Copiado" : "Copiar resposta"}
                    </button>
                  )}
                  {message.role === "assistant" && message.usage && (
                    <UsageBadge usage={message.usage} />
                  )}
                </div>
              </article>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-sm text-[#A1A8B3]">
                <LoaderCircle size={16} className="animate-spin text-[#A88AFD]" />
                Preparando sua ideia...
              </div>
            )}
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <div>
                  <p>{error}</p>
                  {error.includes("Entre na sua conta") && <Link href="/login" className="mt-1 inline-block underline">Ir para o login</Link>}
                </div>
              </div>
            )}
            {notice && (
              <p role="status" className="rounded-xl border border-green-400/20 bg-green-500/10 px-4 py-3 text-sm text-green-300">
                {notice}
              </p>
            )}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
            className="border-t border-white/8 p-4 sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-[#C9CDD5] hover:bg-white/[0.04]"
                >
                  <Paperclip size={15} />
                  Anexar imagens
                </button>
                <button
                  type="button"
                  onClick={() => setReferencePanelOpen((value) => !value)}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-[#C9CDD5] hover:bg-white/[0.04]"
                >
                  <ImageIcon size={15} />
                  Referências salvas
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(event) => {
                    void addLocalImages(event.currentTarget.files);
                    event.currentTarget.value = "";
                  }}
                />
              </div>
              <label className="flex items-center gap-2 text-[10px] text-[#686F7B]">
                Inserir prompt pronto
                <select
                  value=""
                  onChange={(event) =>
                    insertPromptShortcut(event.target.value)
                  }
                  className="h-9 max-w-52 rounded-lg border border-white/10 bg-[#202631] px-3 text-xs text-[#D8DCE3]"
                  aria-label="Inserir prompt pronto no chat"
                >
                  <option value="">Escolher...</option>
                  <optgroup label="Exemplos oficiais">
                    {promptExamples.map((example) => (
                      <option
                        key={example.id}
                        value={`official:${example.id}`}
                      >
                        {example.title}
                      </option>
                    ))}
                  </optgroup>
                  {personalPrompts.length > 0 && (
                    <optgroup label="Meus prompts">
                      {personalPrompts.map((prompt) => (
                        <option
                          key={prompt.id}
                          value={`personal:${prompt.id}`}
                        >
                          {prompt.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </label>
              <label className="flex items-center gap-2 text-[10px] text-[#686F7B]">
                Adicionar detalhe da cena
                <select
                  value=""
                  onChange={(event) =>
                    insertSceneShortcut(event.target.value)
                  }
                  className="h-9 max-w-52 rounded-lg border border-white/10 bg-[#202631] px-3 text-xs text-[#D8DCE3]"
                  aria-label="Adicionar detalhe da cena ao chat"
                >
                  <option value="">Escolher...</option>
                  {(["Câmera", "Hora e iluminação", "Atmosfera"] as SceneShortcutGroup[]).map(
                    (group) => (
                      <optgroup key={group} label={group}>
                        {sceneShortcuts
                          .filter((shortcut) => shortcut.group === group)
                          .map((shortcut) => (
                            <option key={shortcut.id} value={shortcut.id}>
                              {shortcut.label}
                            </option>
                          ))}
                      </optgroup>
                    ),
                  )}
                </select>
              </label>
            </div>
            {(localImages.length > 0 || selectedSavedIds.length > 0) && (
              <div className="mb-3 flex flex-wrap gap-2">
                {localImages.map((image) => (
                  <span
                    key={image.id}
                    className="inline-flex max-w-52 items-center gap-2 rounded-lg border border-white/10 bg-[#202631] px-2 py-1 text-[10px] text-[#C9CDD5]"
                  >
                    <span className="truncate">{image.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setLocalImages((current) =>
                          current.filter((item) => item.id !== image.id),
                        )
                      }
                      aria-label={`Remover ${image.name}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
                {savedImages
                  .filter((image) => selectedSavedIds.includes(image.id))
                  .map((image) => (
                    <span
                      key={image.id}
                      className="inline-flex max-w-52 items-center gap-2 rounded-lg border border-[#9B6DFF]/30 bg-[#9B6DFF]/10 px-2 py-1 text-[10px] text-[#D8DCE3]"
                    >
                      <span className="truncate">{image.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedSavedIds((current) =>
                            current.filter((id) => id !== image.id),
                          )
                        }
                        aria-label={`Remover ${image.name}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
              </div>
            )}
            {referencePanelOpen && (
              <div className="mb-3 max-h-56 overflow-y-auto rounded-xl border border-white/10 bg-[#111419] p-3">
                {savedImages.length === 0 ? (
                  <p className="text-xs text-[#7D8694]">
                    Nenhuma imagem salva na biblioteca.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {savedImages.map((image) => {
                      const selected = selectedSavedIds.includes(image.id);
                      return (
                        <button
                          key={image.id}
                          type="button"
                          onClick={() =>
                            setSelectedSavedIds((current) =>
                              selected
                                ? current.filter((id) => id !== image.id)
                                : [...current, image.id].slice(-4),
                            )
                          }
                          className={`overflow-hidden rounded-lg border text-left ${
                            selected
                              ? "border-[#9B6DFF] bg-[#9B6DFF]/10"
                              : "border-white/10 bg-[#202631]"
                          }`}
                        >
                          {image.signedUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={image.signedUrl}
                              alt=""
                              className="h-16 w-full object-cover"
                            />
                          ) : (
                            <div className="grid h-16 place-items-center text-[#7D8694]">
                              <ImageIcon size={18} />
                            </div>
                          )}
                          <span className="block truncate px-2 py-1.5 text-[10px] text-[#C9CDD5]">
                            {image.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            <label htmlFor="idea-prompt" className="sr-only">Sua ideia para o vídeo</label>
            <textarea
              id="idea-prompt"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void sendMessage();
                }
              }}
              maxLength={6000}
              rows={3}
              placeholder="Ex.: Crie prompts para transformar estas imagens em um vídeo cinematográfico de 15 segundos..."
              className="max-h-48 min-h-24 w-full resize-y rounded-xl border border-white/10 bg-[#111419] px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-[#686F7B] focus:border-[#9B6DFF]/60"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-[#7D8694]">{prompt.length}/6000 · Enter envia, Shift+Enter quebra linha</span>
              <button
                type="submit"
                disabled={
                  sending ||
                  (!prompt.trim() && localImages.length === 0 && selectedSavedIds.length === 0) ||
                  (promptMode && (!projectId || !scriptId || !toolId || !promptType))
                }
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#9B6DFF] px-4 text-sm font-semibold text-white transition hover:bg-[#A87DFF] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? "Criando prompts..." : "Criar prompts"}
                {sending ? <LoaderCircle size={15} className="animate-spin" /> : <ArrowUp size={15} />}
              </button>
            </div>
          </form>
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-white/8 bg-[#181C23] p-5">
            <h2 className="text-sm font-semibold">Acesso rápido</h2>
            <p className="mt-1 text-xs leading-5 text-[#7D8694]">
              Abra o módulo necessário sem interromper a conversa.
            </p>
            <div className="mt-4 grid gap-2">
              <Link
                href="/projetos"
                className="flex items-center rounded-xl border border-white/8 bg-[#202631] px-3 py-3 text-sm text-[#D8DCE3] hover:border-[#9B6DFF]/40"
              >
                <FolderKanban size={17} className="text-[#A88AFD]" />
                <span className="ml-3">Meus projetos</span>
                <ChevronRight size={15} className="ml-auto text-[#686F7B]" />
              </Link>
              <Link
                href="/ferramentas"
                className="flex items-center rounded-xl border border-white/8 bg-[#202631] px-3 py-3 text-sm text-[#D8DCE3] hover:border-[#9B6DFF]/40"
              >
                <Library size={17} className="text-[#64A3FF]" />
                <span className="ml-3">Ferramentas externas</span>
                <ChevronRight size={15} className="ml-auto text-[#686F7B]" />
              </Link>
              <Link
                href="/arquivos"
                className="flex items-center rounded-xl border border-white/8 bg-[#202631] px-3 py-3 text-sm text-[#D8DCE3] hover:border-[#9B6DFF]/40"
              >
                <ImageIcon size={17} className="text-[#A6D85A]" />
                <span className="ml-3">Referências visuais</span>
                <ChevronRight size={15} className="ml-auto text-[#686F7B]" />
              </Link>
              <Link
                href="/prompts"
                className="flex items-center rounded-xl border border-white/8 bg-[#202631] px-3 py-3 text-sm text-[#D8DCE3] hover:border-[#9B6DFF]/40"
              >
                <Clapperboard size={17} className="text-[#F8C15B]" />
                <span className="ml-3">Biblioteca de prompts</span>
                <ChevronRight size={15} className="ml-auto text-[#686F7B]" />
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-white/8 bg-[#181C23] p-5">
            <h2 className="text-sm font-semibold">Contexto opcional</h2>
            <p className="mt-1 text-xs leading-5 text-[#7D8694]">
              Você pode conversar sem selecionar nada. Use o contexto apenas quando quiser orientar a resposta.
            </p>

            <label className="mt-4 block text-xs font-medium text-[#A1A8B3]">
              Projeto
              <select
                value={projectId}
                onChange={(event) => chooseProject(event.target.value)}
                disabled={loadingContext}
                className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white outline-none focus:border-[#9B6DFF]"
              >
                <option value="">Sem projeto</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="mt-3 block text-xs font-medium text-[#A1A8B3]">
              Personagem
              <select
                value={characterId}
                onChange={(event) => setCharacterId(event.target.value)}
                disabled={loadingContext}
                className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white outline-none focus:border-[#9B6DFF]"
              >
                <option value="">Sem personagem</option>
                {characters.map((character) => (
                  <option key={character.id} value={character.id}>
                    {character.name}
                  </option>
                ))}
              </select>
            </label>

            {selectedProject && (
              <p className="mt-3 text-xs text-[#7D8694]">
                {selectedProject.channel_id || selectedProject.character_id
                  ? "Canal e personagem associados podem ser usados automaticamente."
                  : "Este projeto ainda não possui canal ou personagem associado."}
              </p>
            )}

            <details className="mt-4 border-t border-white/8 pt-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-[#C9CDD5]">
                Geração avançada de prompts
                <ChevronDown size={15} className="text-[#7D8694]" />
              </summary>
              <div className="mt-4">
                <label className="block text-xs font-medium text-[#A1A8B3]">
                  Tipo de geração
                  <select
                    value={mode}
                    onChange={(event) =>
                      setMode(event.target.value as "chat" | "prompt_generation")
                    }
                    disabled={loadingContext}
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white outline-none focus:border-[#9B6DFF]"
                  >
                    <option value="chat">Conversa e roteiro</option>
                    <option value="prompt_generation">Gerar prompts profissionais</option>
                  </select>
                </label>

                {promptMode && (
                  <>
                    <label className="mt-3 block text-xs font-medium text-[#A1A8B3]">
                      Roteiro
                      <select
                        value={scriptId}
                        onChange={(event) => setScriptId(event.target.value)}
                        disabled={loadingContext || loadingScripts || !projectId}
                        className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white outline-none focus:border-[#9B6DFF]"
                      >
                        <option value="">Selecione um roteiro</option>
                        {scripts.map((script) => (
                          <option key={script.id} value={script.id}>
                            {script.title || "Roteiro sem título"}
                            {script.approved ? " · aprovado" : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="mt-3 block text-xs font-medium text-[#A1A8B3]">
                      Ferramenta
                      <select
                        value={toolId}
                        onChange={(event) => setToolId(event.target.value)}
                        disabled={loadingContext}
                        className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white outline-none focus:border-[#9B6DFF]"
                      >
                        <option value="">Selecione uma ferramenta</option>
                        {tools.map((tool) => (
                          <option key={tool.id} value={tool.id}>
                            {tool.name} · {tool.category}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="mt-3 block text-xs font-medium text-[#A1A8B3]">
                      Tipo de prompt
                      <select
                        value={promptType}
                        onChange={(event) => setPromptType(event.target.value)}
                        disabled={loadingContext}
                        className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white outline-none focus:border-[#9B6DFF]"
                      >
                        <option value="">Selecione o tipo</option>
                        <option value="image">Geração de imagens</option>
                        <option value="text_to_video">Text-to-Video</option>
                        <option value="image_to_video">Image-to-Video</option>
                        <option value="continuity">Continuidade visual</option>
                        <option value="narration">Narração</option>
                        <option value="audio">Trilha e efeitos sonoros</option>
                        <option value="editing">Edição</option>
                        <option value="thumbnail">Thumbnail</option>
                      </select>
                    </label>
                  </>
                )}
              </div>
            </details>
          </section>

          <section className="rounded-2xl border border-[#398BFF]/15 bg-[#398BFF]/[0.05] p-5">
            <h2 className="text-sm font-semibold text-[#D8DCE3]">Flatkey</h2>
            <p className="mt-2 text-xs leading-5 text-[#A1A8B3]">
              {integration?.configured
                ? `Modelo ${integration.model} disponível.`
                : "A integração será exibida como indisponível até a chave ser configurada."}
            </p>
            <a
              href="https://docs.flatkey.ai/"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#64A3FF] hover:underline"
            >
              Documentação Flatkey <ExternalLink size={12} />
            </a>
          </section>
        </aside>
      </div>
    </div>
  );
}
