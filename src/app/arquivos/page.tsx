"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, FileUp, LoaderCircle, RefreshCw, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { withTimeout } from "@/lib/with-timeout";

type Asset = {
  id: string;
  name: string;
  category: string;
  storage_bucket: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
  signedUrl?: string;
};

const categories = ["Referência visual", "Personagem", "Projeto", "Cena", "Imagem", "Vídeo", "Áudio", "Outro"];

export default function AssetsPage() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [category, setCategory] = useState(categories[0]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAssets = useCallback(async () => {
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
        setError(sessionError?.message || "Entre na sua conta para acessar os arquivos.");
        return;
      }
      const { data, error: queryError } = await withTimeout(
        supabase.from("assets").select("*").order("created_at", { ascending: false }),
        "Carregamento dos arquivos",
      );
      if (queryError) {
        setError(queryError.message);
        return;
      }

      const withUrls = await Promise.all(
        ((data ?? []) as Asset[]).map(async (asset) => {
          const { data: signed, error: signedError } = await withTimeout(
            supabase.storage
              .from(asset.storage_bucket)
              .createSignedUrl(asset.storage_path, 3600),
            "Geração do link temporário",
          );
          if (signedError) return asset;
          return { ...asset, signedUrl: signed.signedUrl };
        }),
      );
      setAssets(withUrls);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar os arquivos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void loadAssets(), 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadAssets]);

  async function uploadAsset(file: File) {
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
      const objectPath = `${ownerId}/media/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await withTimeout(
        supabase.storage
          .from("feranix-assets")
          .upload(objectPath, file, { contentType: file.type || undefined }),
        "Envio do arquivo",
        60000,
      );
      if (uploadError) {
        setError(uploadError.message);
        return;
      }

      const { error: insertError } = await withTimeout(
        supabase.from("assets").insert({
          owner_id: ownerId,
          name: file.name,
          category,
          storage_bucket: "feranix-assets",
          storage_path: objectPath,
          mime_type: file.type || null,
          size_bytes: file.size,
        }),
        "Salvamento do registro do arquivo",
      );
      if (insertError) {
        const { error: cleanupError } = await withTimeout(
          supabase.storage.from("feranix-assets").remove([objectPath]),
          "Limpeza do arquivo enviado",
        );
        setError(cleanupError ? `${insertError.message} Falha ao remover arquivo enviado: ${cleanupError.message}` : insertError.message);
        return;
      }

      if (fileInput.current) fileInput.current.value = "";
      setNotice("Arquivo enviado e associado à sua biblioteca.");
      await loadAssets();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Não foi possível enviar o arquivo.");
    } finally {
      setUploading(false);
    }
  }

  async function deleteAsset(asset: Asset) {
    if (!window.confirm(`Excluir “${asset.name}” e o arquivo armazenado?`)) return;
    try {
      const supabase = createClient();
      if (!supabase) {
        setError("Supabase não configurado.");
        return;
      }
      const { error: removeError } = await withTimeout(
        supabase.storage.from(asset.storage_bucket).remove([asset.storage_path]),
        "Exclusão do arquivo",
      );
      if (removeError) {
        setError(removeError.message);
        return;
      }
      const { error: deleteError } = await withTimeout(
        supabase.from("assets").delete().eq("id", asset.id),
        "Exclusão do registro do arquivo",
      );
      if (deleteError) {
        setError(`Arquivo removido, mas o registro não foi excluído: ${deleteError.message}`);
        return;
      }
      setNotice("Arquivo excluído.");
      await loadAssets();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Não foi possível excluir o arquivo.");
    }
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      <header className="mb-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#9B6DFF]">Produção pessoal</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Arquivos de produção</h1>
        <p className="mt-2 text-sm text-[#A1A8B3]">Armazene referências, imagens e mídias em seu bucket privado do Supabase.</p>
      </header>

      <section className="mb-5 rounded-2xl border border-white/8 bg-[#181C23] p-5">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const file = fileInput.current?.files?.[0];
            if (file) void uploadAsset(file);
          }}
          className="grid gap-4 md:grid-cols-[1fr_220px_auto] md:items-end"
        >
          <label className="block text-sm text-[#C9CDD5]">
            Arquivo
            <input ref={fileInput} type="file" required className="mt-2 block w-full rounded-xl border border-white/10 bg-[#202631] p-2.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#9B6DFF] file:px-3 file:py-2 file:text-white" />
          </label>
          <label className="block text-sm text-[#C9CDD5]">
            Categoria
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#202631] px-3 text-sm">
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <button type="submit" disabled={uploading} className="flex h-11 items-center justify-center rounded-xl bg-[#9B6DFF] px-5 text-sm font-semibold disabled:opacity-50">
            {uploading ? <LoaderCircle size={16} className="mr-2 animate-spin" /> : <FileUp size={16} className="mr-2" />}
            {uploading ? "Enviando..." : "Enviar arquivo"}
          </button>
        </form>
        <p className="mt-3 text-xs text-[#7D8694]">O bucket configurado aceita até 50 MB por arquivo.</p>
      </section>

      {error && <p role="alert" className="mb-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-xl bg-green-500/10 px-4 py-3 text-sm text-green-300">{notice}</p>}

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Seus arquivos ({assets.length})</h2>
        <button type="button" onClick={() => void loadAssets()} disabled={loading} className="flex h-9 items-center rounded-lg border border-white/8 px-3 text-xs text-[#C9CDD5]">
          <RefreshCw size={14} className={`mr-2 ${loading ? "animate-spin" : ""}`} /> Atualizar
        </button>
      </div>
      {loading ? (
        <div className="grid min-h-48 place-items-center rounded-2xl border border-white/8 bg-[#181C23] text-sm text-[#A1A8B3]">Carregando arquivos...</div>
      ) : assets.length === 0 ? (
        <div className="grid min-h-64 place-items-center rounded-2xl border border-white/8 bg-[#181C23] text-center">
          <div><FileUp size={22} className="mx-auto text-[#9B6DFF]" /><p className="mt-3 text-sm font-semibold">Nenhum arquivo armazenado</p></div>
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {assets.map((asset) => (
            <article key={asset.id} className="overflow-hidden rounded-2xl border border-white/8 bg-[#181C23]">
              {asset.mime_type?.startsWith("image/") && asset.signedUrl ? (
                <a href={asset.signedUrl} target="_blank" rel="noreferrer" className="block aspect-video bg-[#202631]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={asset.signedUrl} alt={asset.name} className="h-full w-full object-cover" />
                </a>
              ) : (
                <div className="grid aspect-video place-items-center bg-[#202631] text-xs text-[#7D8694]">{asset.mime_type ?? "Arquivo"}</div>
              )}
              <div className="p-4">
                <h3 className="truncate text-sm font-semibold">{asset.name}</h3>
                <p className="mt-1 text-xs text-[#A1A8B3]">{asset.category} · {(Number(asset.size_bytes ?? 0) / 1024 / 1024).toFixed(2)} MB</p>
                <div className="mt-3 flex justify-between">
                  {asset.signedUrl ? (
                    <a href={asset.signedUrl} target="_blank" rel="noreferrer" className="flex h-8 items-center rounded-lg border border-white/10 px-2.5 text-xs text-[#C9CDD5]"><Download size={13} className="mr-1.5" /> Abrir</a>
                  ) : <span className="text-xs text-[#F8C15B]">Link temporário indisponível</span>}
                  <button type="button" onClick={() => void deleteAsset(asset)} aria-label={`Excluir ${asset.name}`} className="grid h-8 w-8 place-items-center rounded-lg text-[#A1A8B3] hover:bg-red-500/10 hover:text-red-300"><Trash2 size={14} /></button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
