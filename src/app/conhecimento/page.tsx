"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, ExternalLink, FileUp, LinkIcon, LoaderCircle, RefreshCw, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { withTimeout } from "@/lib/with-timeout";

type KnowledgeDocument = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  storage_bucket: string | null;
  storage_path: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  processing_status: string;
  source_url: string | null;
  source_type: string;
  source_status: string;
  source_checked_at: string | null;
  last_verified_at: string | null;
  created_at: string;
};

const categories = [
  "Geração de imagens",
  "Geração de vídeos",
  "Image-to-Video",
  "Text-to-Video",
  "Continuidade visual",
  "Personagens",
  "Narração",
  "Áudio",
  "Edição",
  "Exportação",
  "Thumbnails",
  "Direitos autorais e licenças",
  "Monetização",
];

export default function KnowledgePage() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [category, setCategory] = useState(categories[0]);
  const [description, setDescription] = useState("");
  const [sourceMode, setSourceMode] = useState<"file" | "link">("file");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceStatus, setSourceStatus] = useState("não confirmado");
  const [sourceCheckedAt, setSourceCheckedAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError("");
    const supabase = createClient();
    if (!supabase) {
      setError("Configure o Supabase no arquivo .env.local.");
      setLoading(false);
      return;
    }

    try {
      const { data: sessionData, error: sessionError } = await withTimeout(
        supabase.auth.getSession(),
        "Verificação de login",
      );
      if (sessionError || !sessionData.session) {
        setError(sessionError?.message || "Entre na sua conta para acessar os documentos.");
        return;
      }

      const { data, error: queryError } = await withTimeout(
        supabase.from("knowledge_documents").select("*").order("created_at", { ascending: false }),
        "Carregamento dos documentos",
      );
      if (queryError) setError(queryError.message);
      else setDocuments((data ?? []) as KnowledgeDocument[]);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar os documentos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void loadDocuments(), 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadDocuments]);

  async function uploadFile(file: File) {
    setUploading(true);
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
        setError(sessionError?.message || "Entre na sua conta antes de enviar arquivos.");
        return;
      }

      const ownerId = sessionData.session.user.id;
      const safeName = file.name.replace(/[^\w.-]+/g, "_");
      const objectPath = `${ownerId}/documents/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await withTimeout(
        supabase.storage
          .from("feranix-assets")
          .upload(objectPath, file, { contentType: file.type || undefined, upsert: false }),
        "Envio do documento",
        60000,
      );

      if (uploadError) {
        setError(uploadError.message);
        return;
      }

      const { data: insertedDocument, error: insertError } = await withTimeout(
        supabase.from("knowledge_documents").insert({
          owner_id: ownerId,
          name: file.name,
          category,
          description: description.trim() || null,
          storage_bucket: "feranix-assets",
          storage_path: objectPath,
          mime_type: file.type || null,
          size_bytes: file.size,
          source_url: sourceUrl.trim() || null,
          source_type: "upload",
          source_status: sourceStatus,
          source_checked_at: sourceCheckedAt || null,
          processing_status: "not_indexed",
        }).select("id").single(),
        "Salvamento do registro do documento",
      );

      if (insertError) {
        const { error: removeError } = await withTimeout(
          supabase.storage.from("feranix-assets").remove([objectPath]),
          "Limpeza do documento enviado",
        );
        setError(
          removeError
            ? `${insertError.message} Também não foi possível limpar o arquivo enviado: ${removeError.message}`
            : insertError.message,
        );
        return;
      }

      setDescription("");
      setSourceUrl("");
      setSourceCheckedAt("");
      setNotice("Arquivo enviado. Extraindo e indexando trechos...");
      if (fileInput.current) fileInput.current.value = "";

      const indexResponse = await fetch("/api/knowledge/index", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: insertedDocument.id }),
      });
      const indexResult = (await indexResponse.json()) as {
        indexedChunks?: number;
        error?: string;
      };
      if (!indexResponse.ok) {
        setError(indexResult.error || "Não foi possível indexar o documento.");
      } else {
        setNotice(`Documento indexado com ${indexResult.indexedChunks ?? 0} trecho(s).`);
      }
      await loadDocuments();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Não foi possível enviar o documento.");
    } finally {
      setUploading(false);
    }
  }

  async function saveLink() {
    setUploading(true);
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
        setError(sessionError?.message || "Entre na sua conta antes de cadastrar links.");
        return;
      }

      const normalizedUrl = sourceUrl.trim();
      const parsedUrl = new URL(normalizedUrl);
      const { error: insertError } = await withTimeout(
        supabase.from("knowledge_documents").insert({
          owner_id: sessionData.session.user.id,
          name: parsedUrl.hostname,
          category,
          description: description.trim() || null,
          storage_bucket: null,
          storage_path: null,
          source_url: normalizedUrl,
          source_type: "link",
          source_status: sourceStatus,
          source_checked_at: sourceCheckedAt || null,
          processing_status: "not_indexed",
        }),
        "Cadastro do link",
      );
      if (insertError) {
        setError(insertError.message);
        return;
      }

      setDescription("");
      setSourceUrl("");
      setSourceCheckedAt("");
      setNotice("Link cadastrado como fonte de conhecimento.");
      await loadDocuments();
    } catch (linkError) {
      setError(linkError instanceof Error ? linkError.message : "Não foi possível cadastrar o link.");
    } finally {
      setUploading(false);
    }
  }

  async function downloadDocument(document: KnowledgeDocument) {
    try {
      const supabase = createClient();
      if (!supabase) {
        setError("Supabase não configurado.");
        return;
      }
      if (document.storage_bucket && document.storage_path) {
        const { data, error: urlError } = await withTimeout(
          supabase.storage.from(document.storage_bucket).createSignedUrl(document.storage_path, 60),
          "Geração do link do documento",
        );
        if (urlError) {
          setError(urlError.message);
          return;
        }
        window.open(data.signedUrl, "_blank", "noopener,noreferrer");
      } else if (document.source_url) {
        window.open(document.source_url, "_blank", "noopener,noreferrer");
      }
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Não foi possível abrir o documento.");
    }
  }

  async function deleteDocument(document: KnowledgeDocument) {
    if (!window.confirm(`Excluir o documento “${document.name}” e o arquivo armazenado?`)) return;
    try {
      const supabase = createClient();
      if (!supabase) {
        setError("Supabase não configurado.");
        return;
      }

      const { error: rowError } = await withTimeout(
        supabase.from("knowledge_documents").delete().eq("id", document.id),
        "Exclusão do registro do documento",
      );
      if (rowError) {
        setError(rowError.message);
        return;
      }
      if (document.storage_bucket && document.storage_path) {
        const { error: fileError } = await withTimeout(
          supabase.storage.from(document.storage_bucket).remove([document.storage_path]),
          "Exclusão do arquivo armazenado",
        );
        if (fileError) {
          setError(`Registro removido, mas o arquivo não foi excluído: ${fileError.message}`);
        } else {
          setNotice("Documento e arquivo excluídos.");
        }
      } else {
        setNotice("Fonte removida.");
      }
      await loadDocuments();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Não foi possível excluir o documento.");
    }
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      <header className="mb-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#9B6DFF]">
          Produção pessoal
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Biblioteca de conhecimento</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#A1A8B3]">
          Armazene documentos, links e referências técnicas. Arquivos suportados são extraídos em trechos e recuperados pelo Estúdio IA conforme a ferramenta e a etapa de produção.
        </p>
      </header>

      <section className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (sourceMode === "link") {
              void saveLink();
              return;
            }
            const file = fileInput.current?.files?.[0];
            if (file) void uploadFile(file);
          }}
          className="h-fit rounded-2xl border border-white/8 bg-[#181C23] p-5"
        >
          <h2 className="text-sm font-semibold">Adicionar fonte</h2>
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#111419] p-1">
            <button type="button" onClick={() => setSourceMode("file")} className={`h-9 rounded-lg text-xs ${sourceMode === "file" ? "bg-[#9B6DFF] text-white" : "text-[#A1A8B3]"}`}>
              <FileUp size={14} className="mr-1 inline" />Arquivo
            </button>
            <button type="button" onClick={() => setSourceMode("link")} className={`h-9 rounded-lg text-xs ${sourceMode === "link" ? "bg-[#9B6DFF] text-white" : "text-[#A1A8B3]"}`}>
              <LinkIcon size={14} className="mr-1 inline" />Link
            </button>
          </div>
          {sourceMode === "file" && (
            <label className="mt-4 block text-sm text-[#C9CDD5]">
              Arquivo
              <input
                ref={fileInput}
                type="file"
                required
                accept=".pdf,.docx,.txt,.md,.markdown,.csv,.json"
                className="mt-2 block w-full rounded-xl border border-white/10 bg-[#202631] p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#9B6DFF] file:px-3 file:py-2 file:text-white"
              />
            </label>
          )}
          <label className="mt-4 block text-sm text-[#C9CDD5]">
            Categoria
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#202631] px-3 text-sm">
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="mt-4 block text-sm text-[#C9CDD5]">
            {sourceMode === "link" ? "URL da documentação" : "URL da fonte oficial (opcional)"}
            <input
              type="url"
              required={sourceMode === "link"}
              value={sourceUrl}
              onChange={(event) => setSourceUrl(event.target.value)}
              placeholder="https://..."
              className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#202631] px-3 text-sm"
            />
          </label>
          <label className="mt-4 block text-sm text-[#C9CDD5]">
            Status da fonte
            <select value={sourceStatus} onChange={(event) => setSourceStatus(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#202631] px-3 text-sm">
              <option>não confirmado</option>
              <option>confirmado</option>
              <option>desatualizado</option>
            </select>
          </label>
          <label className="mt-4 block text-sm text-[#C9CDD5]">
            Data de consulta
            <input type="date" value={sourceCheckedAt} onChange={(event) => setSourceCheckedAt(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#202631] px-3 text-sm" />
          </label>
          <label className="mt-4 block text-sm text-[#C9CDD5]">
            Observações
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} className="mt-2 w-full rounded-xl border border-white/10 bg-[#202631] px-3 py-2 text-sm" />
          </label>
          <button type="submit" disabled={uploading} className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-[#9B6DFF] text-sm font-semibold disabled:opacity-50">
            {uploading
              ? <LoaderCircle size={16} className="mr-2 animate-spin" />
              : sourceMode === "file"
                ? <FileUp size={16} className="mr-2" />
                : <LinkIcon size={16} className="mr-2" />}
            {uploading ? "Salvando..." : sourceMode === "file" ? "Enviar e indexar" : "Cadastrar link"}
          </button>
          <p className="mt-3 text-xs leading-5 text-[#7D8694]">Os arquivos ficam no bucket privado feranix-assets. Limite atual do bucket: 50 MB por arquivo.</p>
        </form>

        <section className="rounded-2xl border border-white/8 bg-[#181C23]">
          <header className="flex items-center justify-between border-b border-white/8 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Documentos armazenados</h2>
              <p className="mt-1 text-xs text-[#7D8694]">{documents.length} documento(s)</p>
            </div>
            <button type="button" onClick={() => void loadDocuments()} disabled={loading} aria-label="Atualizar documentos" className="grid h-9 w-9 place-items-center rounded-lg text-[#A1A8B3] hover:bg-white/[0.05]">
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </header>
          {error && <p role="alert" className="m-4 rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          {notice && <p role="status" className="m-4 rounded-xl bg-green-500/10 px-3 py-2 text-sm text-green-300">{notice}</p>}
          {loading ? (
            <div className="grid min-h-44 place-items-center text-sm text-[#A1A8B3]">Carregando...</div>
          ) : documents.length === 0 ? (
            <div className="grid min-h-64 place-items-center px-6 text-center">
              <div>
                <FileUp size={22} className="mx-auto text-[#9B6DFF]" />
                <p className="mt-3 text-sm font-semibold">Sua biblioteca está vazia</p>
                <p className="mt-1 text-sm text-[#A1A8B3]">Importe seus primeiros documentos de referência.</p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-white/8">
              {documents.map((document) => (
                <article key={document.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold">{document.name}</h3>
                    <p className="mt-1 text-xs text-[#A1A8B3]">
                      {document.category} · {document.source_status} · {document.processing_status}
                    </p>
                    {document.source_url && (
                      <p className="mt-1 truncate text-xs text-[#64A3FF]">{document.source_url}</p>
                    )}
                    {document.description && <p className="mt-1 text-xs text-[#7D8694]">{document.description}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => void downloadDocument(document)} className="flex h-9 items-center rounded-lg border border-white/10 px-3 text-xs text-[#C9CDD5] hover:bg-white/[0.04]">
                      {document.storage_path
                        ? <Download size={14} className="mr-1.5" />
                        : <ExternalLink size={14} className="mr-1.5" />}
                      Abrir
                    </button>
                    <button type="button" onClick={() => void deleteDocument(document)} aria-label={`Excluir ${document.name}`} className="grid h-9 w-9 place-items-center rounded-lg text-[#A1A8B3] hover:bg-red-500/10 hover:text-red-300">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </div>
  );
}
