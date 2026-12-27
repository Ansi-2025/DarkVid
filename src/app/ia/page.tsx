"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  LoaderCircle,
  MessageSquareText,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { withTimeout } from "@/lib/with-timeout";

type ChatMessage = { role: "user" | "assistant"; content: string };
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
type IntegrationStatus = {
  configured: boolean;
  model: string;
  referencesAvailable: boolean;
};

const starters = [
  "Crie uma ideia de vídeo sobre uma invenção surpreendente que mudou o cotidiano.",
  "Transforme este tema em um roteiro curto com gancho forte e cenas visuais: ",
  "Sugira três conceitos de vídeo para a série FERANIX LAB sobre tecnologia.",
];

export default function AiStudioPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState("");
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [channels, setChannels] = useState<Option[]>([]);
  const [characters, setCharacters] = useState<Option[]>([]);
  const [tools, setTools] = useState<ToolOption[]>([]);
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
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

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

      const [projectResult, channelResult, characterResult, toolResult] = await Promise.all([
        withTimeout(
          supabase.from("projects").select("id, name, channel_id, character_id").neq("status", "arquivado").order("updated_at", { ascending: false }),
          "Carregamento dos projetos",
        ),
        withTimeout(
          supabase.from("channels").select("id, name").order("name"),
          "Carregamento dos canais",
        ),
        withTimeout(
          supabase.from("characters").select("id, name").eq("status", "ativo").order("name"),
          "Carregamento dos personagens",
        ),
        withTimeout(
          supabase.from("tools").select("id, name, category").order("name"),
          "Carregamento das ferramentas",
        ),
      ]);
      const failedResult = [projectResult, channelResult, characterResult, toolResult].find((result) => result.error);
      if (failedResult?.error) throw new Error(failedResult.error.message);
      setProjects((projectResult.data ?? []) as ProjectOption[]);
      setChannels((channelResult.data ?? []) as Option[]);
      setCharacters((characterResult.data ?? []) as Option[]);
      setTools((toolResult.data ?? []) as ToolOption[]);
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

  async function sendMessage(message = prompt) {
    const content = message.trim();
    if (!content || sending) return;
    setError("");
    setSending(true);
    const history = [...messages, { role: "user" as const, content }];
    setMessages(history);
    setPrompt("");

    try {
      const response = await withTimeout(
        fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: content,
            messages: messages.slice(-4),
            projectId,
            channelId,
            characterId,
            mode,
            toolId,
            promptType,
            scriptId,
          }),
        }),
        "Geração da resposta",
        65000,
      );
      const result = (await response.json()) as { content?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "A geração não foi concluída.");
      if (!result.content) throw new Error("A IA retornou uma resposta vazia.");
      setMessages((current) => [...current, { role: "assistant", content: result.content! }]);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Falha inesperada ao gerar a resposta.");
    } finally {
      setSending(false);
    }
  }

  function clearConversation() {
    setMessages([]);
    setPrompt("");
    setError("");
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
            <Sparkles size={14} /> Pré-produção com IA
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Estúdio IA</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#A1A8B3]">
            Descreva sua ideia. A IA consulta as referências do FERANIX e pode usar o contexto real do seu projeto, canal e personagem.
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
        <section className="flex min-h-[650px] flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#181C23]">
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

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            {messages.length === 0 && (
              <div className="mx-auto mt-10 max-w-2xl text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-[#9B6DFF]/20 bg-[#9B6DFF]/10 text-[#B59AFF]">
                  <Sparkles size={24} />
                </div>
                <h3 className="mt-4 text-base font-semibold">Vamos transformar sua ideia em vídeo</h3>
                <p className="mt-2 text-sm leading-6 text-[#A1A8B3]">
                  Peça um conceito, roteiro por cenas, narração, prompts visuais ou uma recomendação de ferramentas. As condições comerciais são tratadas como não verificadas até consulta oficial.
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
                  <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
                  {message.role === "assistant" && (
                    <button
                      type="button"
                      onClick={() => void copyMessage(message.content, index)}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#A1A8B3] hover:text-white"
                    >
                      {copiedIndex === index ? <Check size={13} /> : <Copy size={13} />}
                      {copiedIndex === index ? "Copiado" : "Copiar resposta"}
                    </button>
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
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
            className="border-t border-white/8 p-4 sm:p-5"
          >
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
              placeholder={
                promptMode
                  ? "Ex.: Gere prompts para a cena 1, preservando a aparência do personagem e a continuidade..."
                  : "Ex.: Quero um vídeo curto mostrando como uma ponte levadiça funciona, com um gancho visual e explicação simples..."
              }
              className="max-h-48 min-h-24 w-full resize-y rounded-xl border border-white/10 bg-[#111419] px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-[#686F7B] focus:border-[#9B6DFF]/60"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-[#7D8694]">{prompt.length}/6000 · Enter envia, Shift+Enter quebra linha</span>
              <button
                type="submit"
                disabled={
                  sending ||
                  !prompt.trim() ||
                  (promptMode && (!projectId || !scriptId || !toolId || !promptType))
                }
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#9B6DFF] px-4 text-sm font-semibold text-white transition hover:bg-[#A87DFF] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? "Gerando..." : "Gerar"}
                {sending ? <LoaderCircle size={15} className="animate-spin" /> : <ArrowUp size={15} />}
              </button>
            </div>
          </form>
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-white/8 bg-[#181C23] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Contexto da produção</h2>
              <ChevronDown size={16} className="text-[#7D8694]" />
            </div>
            <p className="mt-1 text-xs leading-5 text-[#7D8694]">Os registros selecionados vão ao modelo. O motor filtra as referências pelo tema e limita o histórico e o tamanho da resposta.</p>

            <label className="mt-4 block text-xs font-medium text-[#A1A8B3]">
              Tipo de geração
              <select
                value={mode}
                onChange={(event) => setMode(event.target.value as "chat" | "prompt_generation")}
                disabled={loadingContext}
                className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white outline-none focus:border-[#9B6DFF]"
              >
                <option value="chat">Conversa e roteiro</option>
                <option value="prompt_generation">Gerar prompts profissionais</option>
              </select>
            </label>

            <label className="mt-4 block text-xs font-medium text-[#A1A8B3]">
              Projeto
              <select
                value={projectId}
                onChange={(event) => chooseProject(event.target.value)}
                disabled={loadingContext}
                className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white outline-none focus:border-[#9B6DFF]"
              >
                <option value="">Sem projeto</option>
                {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
            </label>

            {promptMode && (
              <>
                <label className="mt-3 block text-xs font-medium text-[#A1A8B3]">
                  Roteiro existente
                  <select
                    value={scriptId}
                    onChange={(event) => setScriptId(event.target.value)}
                    disabled={loadingContext || loadingScripts || !projectId}
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white outline-none focus:border-[#9B6DFF]"
                  >
                    <option value="">Selecione um roteiro</option>
                    {scripts.map((script) => (
                      <option key={script.id} value={script.id}>
                        {script.title || "Roteiro sem título"}{script.approved ? " · aprovado" : ""}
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
                    {tools.map((tool) => <option key={tool.id} value={tool.id}>{tool.name} · {tool.category}</option>)}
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

            <label className="mt-3 block text-xs font-medium text-[#A1A8B3]">
              Canal
              <select
                value={channelId}
                onChange={(event) => setChannelId(event.target.value)}
                disabled={loadingContext}
                className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white outline-none focus:border-[#9B6DFF]"
              >
                <option value="">Sem canal</option>
                {channels.map((channel) => <option key={channel.id} value={channel.id}>{channel.name}</option>)}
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
                {characters.map((character) => <option key={character.id} value={character.id}>{character.name}</option>)}
              </select>
            </label>
            {selectedProject && (
              <p className="mt-3 text-xs text-[#7D8694]">
                {selectedProject.channel_id || selectedProject.character_id ? "Canal e personagem associados foram selecionados automaticamente quando disponíveis." : "Este projeto ainda não tem canal ou personagem associados."}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-white/8 bg-[#181C23] p-5">
            <h2 className="text-sm font-semibold">Integração</h2>
            <dl className="mt-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-sm">
                <dt className="text-[#7D8694]">Provedor</dt>
                <dd className="text-[#D8DCE3]">Flatkey</dd>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <dt className="text-[#7D8694]">Modelo</dt>
                <dd className="max-w-40 break-all text-right text-[#D8DCE3]">{integration?.model ?? "Verificando..."}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <dt className="text-[#7D8694]">Chave</dt>
                <dd className={integration?.configured ? "text-[#A6D85A]" : "text-[#F8C15B]"}>
                  {integration?.configured ? "Presente · não testada" : "Não configurada"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <dt className="text-[#7D8694]">Referências</dt>
                <dd className={integration?.referencesAvailable ? "text-[#A6D85A]" : "text-red-300"}>
                  {integration?.referencesAvailable ? "Disponíveis" : "Não encontradas"}
                </dd>
              </div>
            </dl>
            <a
              href="https://docs.flatkey.ai/"
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#64A3FF] hover:underline"
            >
              Documentação Flatkey <ExternalLink size={12} />
            </a>
            <button
              type="button"
              onClick={() => void sendMessage('Responda somente: "Teste Flatkey concluído."')}
              disabled={sending || !integration?.configured}
              className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#398BFF]/20 bg-[#398BFF]/10 px-3 text-xs font-semibold text-[#8DBEFF] transition hover:bg-[#398BFF]/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Testar integração (usa tokens)
            </button>
            <p className="mt-2 text-[11px] leading-4 text-[#7D8694]">O teste faz uma solicitação real ao modelo e pode consumir saldo Flatkey.</p>
          </section>

          <section className="rounded-2xl border border-[#398BFF]/15 bg-[#398BFF]/[0.05] p-5">
            <h2 className="text-sm font-semibold text-[#D8DCE3]">Referências do FERANIX</h2>
            <p className="mt-2 text-sm leading-6 text-[#A1A8B3]">
              A transcrição de planejamento é consultada pelo backend em cada solicitação. Dados sobre preços, limites e licenças podem estar desatualizados e não são tratados como confirmação atual.
            </p>
            <Link href="/conhecimento" className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#64A3FF] hover:underline">
              Gerenciar documentos <ExternalLink size={12} />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
