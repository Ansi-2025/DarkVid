"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  CopyPlus,
  ExternalLink,
  Search,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { withTimeout } from "@/lib/with-timeout";
import {
  promptExampleCategories,
  promptExamples,
  serializePromptExample,
  type PromptExample,
  type PromptExampleCategory,
} from "@/lib/prompt-examples";

type CategoryFilter = "Todas" | PromptExampleCategory;

export function OfficialPromptLibrary() {
  const [category, setCategory] = useState<CategoryFilter>("Todas");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return promptExamples.filter((example) => {
      const categoryMatches =
        category === "Todas" || example.category === category;
      const searchMatches =
        !term ||
        example.title.toLocaleLowerCase().includes(term) ||
        example.description.toLocaleLowerCase().includes(term) ||
        example.prompt.toLocaleLowerCase().includes(term) ||
        example.recommendedTool.toLocaleLowerCase().includes(term);
      return categoryMatches && searchMatches;
    });
  }, [category, search]);

  async function copyExample(example: PromptExample) {
    try {
      await navigator.clipboard.writeText(example.prompt);
      setCopiedId(example.id);
      setError("");
      window.setTimeout(() => setCopiedId(""), 1500);
    } catch {
      setError("Não foi possível copiar. Verifique a permissão da área de transferência.");
    }
  }

  async function duplicateExample(example: PromptExample) {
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
        "Verificação de login",
      );
      if (sessionError || !sessionData.session) {
        setError(sessionError?.message || "Entre na sua conta para duplicar um exemplo.");
        return;
      }
      const { error: insertError } = await withTimeout(
        supabase.from("prompts").insert({
          owner_id: sessionData.session.user.id,
          title: `${example.title} — personalizado`,
          category: example.category,
          content: serializePromptExample(example),
          compatible_tool: example.recommendedTool,
          favorite: false,
          version: 1,
        }),
        "Duplicação do exemplo",
      );
      if (insertError) {
        setError(insertError.message);
        return;
      }
      setNotice("Exemplo duplicado na biblioteca pessoal.");
      window.dispatchEvent(new Event("feranix-prompts-updated"));
    } catch (duplicateError) {
      setError(
        duplicateError instanceof Error
          ? duplicateError.message
          : "Não foi possível duplicar o exemplo.",
      );
    }
  }

  return (
    <section>
      <header className="mb-5">
        <div className="flex items-center gap-2 text-[#A88AFD]">
          <Sparkles size={16} />
          <p className="text-xs font-semibold uppercase tracking-[0.14em]">
            Exemplos oficiais FERANIX
          </p>
        </div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[28px]">
          Biblioteca inicial de prompts
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#A1A8B3]">
          Exemplos profissionais prontos para copiar ou personalizar. As
          recomendações de plataforma permanecem marcadas para validação oficial.
        </p>
      </header>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7D8694]"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar título, descrição ou conteúdo..."
            className="h-11 w-full rounded-xl border border-white/8 bg-[#181C23] pl-10 pr-3 text-sm outline-none focus:border-[#9B6DFF]"
          />
        </label>
        <select
          value={category}
          onChange={(event) =>
            setCategory(event.target.value as CategoryFilter)
          }
          className="h-11 rounded-xl border border-white/8 bg-[#181C23] px-3 text-sm text-[#D8DCE3]"
        >
          {promptExampleCategories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-green-400/20 bg-green-500/10 px-4 py-3 text-sm text-green-300"
        >
          {notice}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((example) => (
          <article
            key={example.id}
            className="rounded-2xl border border-white/8 bg-[#181C23] p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full border border-[#9B6DFF]/25 bg-[#9B6DFF]/10 px-2 py-1 text-[10px] text-[#B59AFF]">
                  Exemplo oficial
                </span>
                <h2 className="mt-3 font-semibold text-[#F3F4F6]">
                  {example.title}
                </h2>
              </div>
            </div>
            <p className="mt-2 text-xs leading-5 text-[#A1A8B3]">
              {example.description}
            </p>
            <p className="mt-3 text-[10px] text-[#7D8694]">
              {example.category} · {example.language}
            </p>

            <details className="mt-4 border-t border-white/8 pt-3">
              <summary className="cursor-pointer text-xs font-medium text-[#C9CDD5]">
                Ver prompt completo
              </summary>
              <div className="mt-3 space-y-3 text-xs leading-5 text-[#D8DCE3]">
                <p>
                  <strong className="text-[#A88AFD]">Objetivo:</strong>{" "}
                  {example.objective}
                </p>
                <p className="whitespace-pre-wrap rounded-lg bg-[#111419] p-3">
                  {example.prompt}
                </p>
                <p>
                  <strong className="text-[#A88AFD]">Referências:</strong>{" "}
                  {example.referenceImages}
                </p>
                <p>
                  <strong className="text-[#A88AFD]">Configurações:</strong>{" "}
                  {example.settings}
                </p>
                {example.negativePrompt && (
                  <p>
                    <strong className="text-[#A88AFD]">Prompt negativo:</strong>{" "}
                    {example.negativePrompt}
                  </p>
                )}
                <p>
                  <strong className="text-[#A88AFD]">Observações:</strong>{" "}
                  {example.notes}
                </p>
                <p>
                  <strong className="text-[#A88AFD]">Ferramenta:</strong>{" "}
                  {example.recommendedTool} · {example.toolStatus}
                </p>
              </div>
            </details>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copyExample(example)}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-[#C9CDD5] hover:bg-white/[0.04]"
              >
                {copiedId === example.id ? (
                  <Check size={14} />
                ) : (
                  <Copy size={14} />
                )}
                {copiedId === example.id ? "Copiado" : "Copiar"}
              </button>
              <button
                type="button"
                onClick={() => void duplicateExample(example)}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#9B6DFF] px-3 text-xs font-semibold text-white"
              >
                <CopyPlus size={14} /> Personalizar
              </button>
            </div>
          </article>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="grid min-h-56 place-items-center rounded-2xl border border-white/8 bg-[#181C23] text-center">
          <div>
            <p className="text-sm font-semibold">Nenhum exemplo encontrado</p>
            <p className="mt-2 text-xs text-[#7D8694]">
              Altere a busca ou escolha outra categoria.
            </p>
          </div>
        </div>
      )}

      <div className="mt-5 rounded-xl border border-[#398BFF]/15 bg-[#398BFF]/[0.05] px-4 py-3 text-xs leading-5 text-[#A1A8B3]">
        <ExternalLink size={14} className="mr-2 inline text-[#64A3FF]" />
        Ferramentas e planos gratuitos devem ser confirmados na fonte oficial antes
        de serem apresentados como disponíveis.
      </div>
    </section>
  );
}
