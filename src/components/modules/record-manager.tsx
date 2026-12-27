"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, CopyPlus, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { withTimeout } from "@/lib/with-timeout";
import type { ChangeEvent } from "react";
import Link from "next/link";

export type RecordField = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "number" | "date" | "url" | "select" | "boolean" | "list";
  required?: boolean;
  options?: string[];
  relation?: "channels" | "characters" | "projects" | "tools";
  placeholder?: string;
  defaultValue?: string | number;
  booleanLabel?: string;
};

export type RecordModuleConfig = {
  title: string;
  description: string;
  table: string;
  fields: RecordField[];
  summaryFields: string[];
  seedCatalog?: boolean;
  relatedLink?: {
    href: string;
    label: string;
  };
};

type StoredRecord = Record<string, unknown> & { id: string };
type RelatedOption = { id: string; name: string };
type CharacterReference = {
  id: string;
  character_id: string;
  storage_bucket: string;
  storage_path: string;
  name: string;
  signedUrl?: string;
};

function display(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  return String(value);
}

export function RecordManager({ config }: { config: RecordModuleConfig }) {
  const [records, setRecords] = useState<StoredRecord[]>([]);
  const [related, setRelated] = useState<Record<string, RelatedOption[]>>({});
  const [characterReferences, setCharacterReferences] = useState<Record<string, CharacterReference[]>>({});
  const [uploadingFor, setUploadingFor] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<StoredRecord | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      if (!supabase) {
        setError("Supabase não configurado. Verifique o arquivo .env.local.");
        return;
      }

      const { data: sessionData, error: sessionError } = await withTimeout(
        supabase.auth.getSession(),
        "Verificação de login",
      );
      if (sessionError) {
        setError(sessionError.message);
        return;
      }
      if (!sessionData.session) {
        setError("Entre na sua conta para acessar seus registros.");
        return;
      }

      const { data, error: queryError } = await withTimeout(
        supabase.from(config.table).select("*").order("created_at", { ascending: false }),
        `Carregamento de ${config.title}`,
      );

      if (queryError) {
        setError(queryError.message);
        return;
      }
      setRecords((data ?? []) as StoredRecord[]);

      if (config.table === "characters" && data?.length) {
      const characterIds = data.map((record) => record.id);
      const { data: assets, error: assetsError } = await withTimeout(
        supabase
          .from("assets")
          .select("id, character_id, storage_bucket, storage_path, name")
          .in("character_id", characterIds)
          .eq("category", "Referência de personagem"),
        "Carregamento das referências visuais",
      );
      if (assetsError) {
        setError(assetsError.message);
      } else {
        const signedReferences = await Promise.all(
          (assets ?? []).map(async (asset) => {
            const { data: signed, error: signedError } = await withTimeout(
              supabase.storage
                .from(asset.storage_bucket)
                .createSignedUrl(asset.storage_path, 3600),
              "Geração do link temporário da imagem",
            );
            if (signedError) {
              return { ...asset, signedUrl: undefined };
            }
            return { ...asset, signedUrl: signed.signedUrl };
          }),
        );
        setCharacterReferences(
          signedReferences.reduce<Record<string, CharacterReference[]>>((grouped, reference) => {
            const list = grouped[reference.character_id] ?? [];
            list.push(reference);
            grouped[reference.character_id] = list;
            return grouped;
          }, {}),
        );
      }
    } else if (config.table === "characters") {
      setCharacterReferences({});
    }

      const relations = [...new Set(config.fields.flatMap((field) => field.relation ? [field.relation] : []))];
      const relationResults = await Promise.all(
        relations.map(async (table) => {
          const { data: options, error: relationError } = await withTimeout(
            supabase.from(table).select("id, name").order("name"),
            `Carregamento dos registros relacionados (${table})`,
          );
          if (relationError) throw relationError;
          return [table, (options ?? []) as RelatedOption[]] as const;
        }),
      );
      setRelated(Object.fromEntries(relationResults));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Falha inesperada ao carregar o módulo.");
    } finally {
      setLoading(false);
    }
  }, [config]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void loadRecords(), 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadRecords]);

  useEffect(() => {
    if (config.table !== "prompts") return;
    const refreshPrompts = () => {
      void loadRecords();
    };
    window.addEventListener("feranix-prompts-updated", refreshPrompts);
    return () =>
      window.removeEventListener("feranix-prompts-updated", refreshPrompts);
  }, [config.table, loadRecords]);

  const filteredRecords = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return records;
    return records.filter((record) =>
      config.fields.some((field) =>
        display(record[field.name]).toLocaleLowerCase().includes(term),
      ),
    );
  }, [config.fields, records, search]);

  function startCreate() {
    setEditing(null);
    setError("");
    setNotice("");
    setDialogOpen(true);
  }

  function startEdit(record: StoredRecord) {
    setEditing(record);
    setError("");
    setNotice("");
    setDialogOpen(true);
  }

  async function saveRecord(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    setNotice("");

    try {
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase não configurado. Crie .env.local com NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY e reinicie o aplicativo.");
      return;
    }
    const { data: sessionData, error: sessionError } = await withTimeout(
      supabase.auth.getSession(),
      "Verificação de login",
    );
    if (sessionError || !sessionData.session) {
      setError(sessionError?.message || "Entre na sua conta para salvar.");
      return;
    }

    if (
      config.table === "scripts" &&
      editing?.approved &&
      formData.get("content") !== editing.content &&
      !window.confirm("Este roteiro está aprovado. Deseja realmente alterar o conteúdo aprovado?")
    ) {
      return;
    }

    const values: Record<string, unknown> = {
      owner_id: sessionData.session.user.id,
    };

    for (const field of config.fields) {
      const rawValue = formData.get(field.name);
      if (field.type === "boolean") {
        values[field.name] = rawValue === "on";
      } else if (field.type === "number") {
        values[field.name] = rawValue === null || rawValue === ""
          ? field.defaultValue ?? null
          : Number(rawValue);
      } else if (field.relation) {
        values[field.name] = rawValue ? String(rawValue) : null;
      } else if (field.type === "list") {
        values[field.name] = String(rawValue ?? "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
      } else {
        values[field.name] = rawValue
          ? String(rawValue).trim()
          : field.defaultValue ?? null;
      }
    }
    if (config.table === "scripts") {
      values.approved_at = values.approved ? new Date().toISOString() : null;
    }

    let recordId = editing?.id;
    let saveError: Error | null = null;
    if (editing) {
      const result = await withTimeout(
        supabase.from(config.table).update(values).eq("id", editing.id),
        "Atualização do registro",
      );
      saveError = result.error;
    } else if (config.table === "characters") {
      const result = await withTimeout(
        supabase.from("characters").insert(values).select("id").single(),
        "Criação do personagem",
      );
      saveError = result.error;
      recordId = result.data?.id;
    } else {
      const result = await withTimeout(
        supabase.from(config.table).insert(values),
        "Criação do registro",
      );
      saveError = result.error;
    }

    if (saveError) {
      setError(saveError.message);
      return;
    }

    let snapshotWarning = "";
    if (config.table === "characters" && recordId) {
      let version = 1;
      if (editing) {
        const { data: latest, error: versionError } = await withTimeout(
          supabase
            .from("character_versions")
            .select("version")
            .eq("character_id", recordId)
            .order("version", { ascending: false })
            .limit(1)
            .maybeSingle(),
          "Leitura da versão anterior",
        );
        if (versionError) {
          snapshotWarning = `Identidade salva, mas não foi possível ler a versão anterior: ${versionError.message}`;
        } else {
          version = (latest?.version ?? 0) + 1;
        }
      }
      if (!snapshotWarning) {
        const snapshotData = Object.fromEntries(
          Object.entries(values).filter(([key]) => key !== "owner_id"),
        );
        const { error: snapshotError } = await withTimeout(
          supabase.from("character_versions").insert({
            owner_id: sessionData.session.user.id,
            character_id: recordId,
            version,
            data: snapshotData,
            notes: editing ? "Versão registrada ao editar a identidade." : "Identidade inicial.",
          }),
          "Registro da versão do personagem",
        );
        if (snapshotError) {
          snapshotWarning = `Identidade salva, mas a versão não foi registrada: ${snapshotError.message}`;
        }
      }
    }

    setDialogOpen(false);
    setNotice(snapshotWarning || (editing ? "Registro atualizado." : "Registro criado."));
    await loadRecords();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar o registro.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(record: StoredRecord) {
    const title = display(record.name ?? record.title);
    if (!window.confirm(`Excluir “${title}”? Esta ação não pode ser desfeita.`)) return;
    try {
      const supabase = createClient();
      if (!supabase) {
        setError("Supabase não configurado.");
        return;
      }

      const { error: deleteError } = await withTimeout(
        supabase.from(config.table).delete().eq("id", record.id),
        "Exclusão do registro",
      );
      if (deleteError) {
        setError(deleteError.message);
        return;
      }
      setNotice("Registro excluído.");
      await loadRecords();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Não foi possível excluir o registro.");
    }
  }

  async function seedToolCatalog() {
    setSaving(true);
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
        setError(sessionError?.message || "Entre na sua conta para cadastrar o catálogo.");
        return;
      }
      const { data, error: seedError } = await withTimeout(
        supabase.rpc("seed_feranix_tool_catalog"),
        "Cadastro do catálogo inicial",
      );
      if (seedError) {
        setError(seedError.message);
        return;
      }
      setNotice(
        Number(data ?? 0) > 0
          ? `${data} ferramenta(s) adicionada(s) ao catálogo.`
          : "O catálogo inicial já está disponível.",
      );
      await loadRecords();
    } catch (seedError) {
      setError(seedError instanceof Error ? seedError.message : "Não foi possível cadastrar o catálogo.");
    } finally {
      setSaving(false);
    }
  }

  async function copyPrompt(record: StoredRecord) {
    try {
      await navigator.clipboard.writeText(String(record.content ?? ""));
      setNotice("Conteúdo do prompt copiado.");
      setError("");
    } catch (clipboardError) {
      setError(clipboardError instanceof Error ? clipboardError.message : "Não foi possível acessar a área de transferência.");
    }
  }

  async function duplicatePrompt(record: StoredRecord) {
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
        setError(sessionError?.message || "Entre na sua conta para duplicar o prompt.");
        return;
      }
      const fields = Object.fromEntries(
        Object.entries(record).filter(([key]) => !["id", "created_at", "updated_at"].includes(key)),
      );
      const { error: duplicateError } = await withTimeout(
        supabase.from("prompts").insert({
          ...fields,
          title: `${String(record.title ?? "Prompt")} (cópia)`,
          owner_id: sessionData.session.user.id,
        }),
        "Duplicação do prompt",
      );
      if (duplicateError) {
        setError(duplicateError.message);
        return;
      }
      setNotice("Prompt duplicado.");
      await loadRecords();
    } catch (duplicateError) {
      setError(duplicateError instanceof Error ? duplicateError.message : "Não foi possível duplicar o prompt.");
    }
  }

  async function uploadCharacterReference(
    event: ChangeEvent<HTMLInputElement>,
    character: StoredRecord,
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("As referências de personagem precisam ser arquivos de imagem.");
      input.value = "";
      return;
    }

    setUploadingFor(character.id);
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
        setError(sessionError?.message || "Entre na sua conta antes de enviar imagens.");
        return;
      }

      const safeName = file.name.replace(/[^\w.-]+/g, "_");
      const objectPath = `${sessionData.session.user.id}/characters/${character.id}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await withTimeout(
        supabase.storage
          .from("feranix-assets")
          .upload(objectPath, file, { contentType: file.type }),
        "Envio da imagem de referência",
        60000,
      );
      if (uploadError) {
        setError(uploadError.message);
        return;
      }

      const { error: assetError } = await withTimeout(
        supabase.from("assets").insert({
          owner_id: sessionData.session.user.id,
          character_id: character.id,
          name: file.name,
          category: "Referência de personagem",
          storage_bucket: "feranix-assets",
          storage_path: objectPath,
          mime_type: file.type,
          size_bytes: file.size,
        }),
        "Salvamento da referência visual",
      );
      if (assetError) {
        const { error: cleanupError } = await withTimeout(
          supabase.storage.from("feranix-assets").remove([objectPath]),
          "Limpeza da imagem enviada",
        );
        setError(cleanupError ? `${assetError.message} Falha ao remover o arquivo enviado: ${cleanupError.message}` : assetError.message);
        return;
      }

      setNotice("Imagem de referência adicionada ao personagem.");
      await loadRecords();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Não foi possível enviar a referência visual.");
    } finally {
      setUploadingFor("");
      input.value = "";
    }
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#9B6DFF]">
            Produção pessoal
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{config.title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A8B3]">{config.description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {config.relatedLink && (
            <Link
              href={config.relatedLink.href}
              className="flex h-11 items-center justify-center rounded-xl border border-white/10 bg-[#202631] px-4 text-sm text-[#C9CDD5]"
            >
              {config.relatedLink.label}
            </Link>
          )}
          {config.seedCatalog && (
            <button
              type="button"
              onClick={() => void seedToolCatalog()}
              disabled={saving}
              className="flex h-11 items-center justify-center rounded-xl border border-[#9B6DFF]/30 bg-[#9B6DFF]/10 px-4 text-sm font-semibold text-[#B59AFF] disabled:opacity-50"
            >
              Cadastrar catálogo inicial
            </button>
          )}
          <button
            type="button"
            onClick={startCreate}
            className="flex h-11 items-center justify-center rounded-xl bg-[#9B6DFF] px-4 text-sm font-semibold text-white"
          >
            <Plus size={17} className="mr-2" />
            Novo registro
          </button>
        </div>
      </header>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <label className="relative block flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7D8694]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Buscar em ${config.title.toLocaleLowerCase()}...`}
            className="h-11 w-full rounded-xl border border-white/8 bg-[#181C23] pl-10 pr-3 text-sm outline-none focus:border-[#9B6DFF]"
          />
        </label>
        <button
          type="button"
          onClick={() => void loadRecords()}
          disabled={loading}
          className="flex h-11 items-center justify-center rounded-xl border border-white/8 bg-[#181C23] px-4 text-sm text-[#C9CDD5] disabled:opacity-50"
        >
          <RefreshCw size={15} className={`mr-2 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          <p>{error}</p>
          {error.includes("Entre na sua conta") && (
            <Link href="/login" className="mt-2 inline-flex font-semibold underline">Ir para o login</Link>
          )}
          {error.includes(".env.local") && (
            <p className="mt-2">Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY e reinicie o aplicativo.</p>
          )}
        </div>
      )}
      {notice && <p role="status" className="mb-4 rounded-xl border border-green-400/20 bg-green-500/10 px-4 py-3 text-sm text-green-300">{notice}</p>}

      {loading ? (
        <div className="grid min-h-56 place-items-center rounded-2xl border border-white/8 bg-[#181C23] text-sm text-[#A1A8B3]">
          Carregando dados...
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="grid min-h-[360px] place-items-center rounded-2xl border border-white/8 bg-[#181C23] px-6 text-center">
          <div>
            <h2 className="text-sm font-semibold">
              {records.length ? "Nenhum resultado para essa busca" : "Ainda não há registros"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#A1A8B3]">
              {records.length
                ? "Altere a busca ou limpe o campo."
                : "Crie um registro para começar. Os dados serão salvos na sua conta Supabase."}
            </p>
            {!records.length && (
              <button onClick={startCreate} className="mt-4 inline-flex h-10 items-center rounded-xl bg-[#9B6DFF] px-4 text-sm font-semibold">
                <Plus size={16} className="mr-2" />
                Novo registro
              </button>
            )}
          </div>
        </div>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredRecords.map((record) => (
            <article key={record.id} className="rounded-2xl border border-white/8 bg-[#181C23] p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">{display(record.name ?? record.title)}</h2>
                  <p className="mt-1 text-xs text-[#7D8694]">{display(record.category ?? record.platform ?? record.status)}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {config.table === "prompts" && (
                    <>
                      <button type="button" aria-label="Copiar prompt" onClick={() => void copyPrompt(record)} className="grid h-9 w-9 place-items-center rounded-lg text-[#A1A8B3] hover:bg-white/[0.06] hover:text-white">
                        <Copy size={15} />
                      </button>
                      <button type="button" aria-label="Duplicar prompt" onClick={() => void duplicatePrompt(record)} className="grid h-9 w-9 place-items-center rounded-lg text-[#A1A8B3] hover:bg-white/[0.06] hover:text-white">
                        <CopyPlus size={15} />
                      </button>
                    </>
                  )}
                  <button type="button" aria-label="Editar registro" onClick={() => startEdit(record)} className="grid h-9 w-9 place-items-center rounded-lg text-[#A1A8B3] hover:bg-white/[0.06] hover:text-white">
                    <Pencil size={15} />
                  </button>
                  <button type="button" aria-label="Excluir registro" onClick={() => void deleteRecord(record)} className="grid h-9 w-9 place-items-center rounded-lg text-[#A1A8B3] hover:bg-red-500/10 hover:text-red-300">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <dl className="mt-4 space-y-2 border-t border-white/8 pt-4">
                {config.summaryFields.map((fieldName) => {
                  const field = config.fields.find((item) => item.name === fieldName);
                  const rawValue = record[fieldName];
                  const value = field?.relation
                    ? related[field.relation]?.find((item) => item.id === rawValue)?.name ?? rawValue
                    : rawValue;
                  return (
                    <div key={fieldName} className="flex justify-between gap-4 text-sm">
                      <dt className="shrink-0 text-[#7D8694]">{field?.label ?? fieldName}</dt>
                      <dd className="truncate text-right text-[#D8DCE3]">{display(value)}</dd>
                    </div>
                  );
                })}
              </dl>
              {config.table === "characters" && (
                <div className="mt-4 border-t border-white/8 pt-4">
                  <label className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-white/10 px-3 text-xs text-[#C9CDD5] hover:bg-white/[0.04]">
                    <Plus size={14} className="mr-1.5" />
                    {uploadingFor === record.id ? "Enviando imagem..." : "Adicionar referência visual"}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingFor === record.id}
                      onChange={(event) => void uploadCharacterReference(event, record)}
                      className="sr-only"
                    />
                  </label>
                  {(characterReferences[record.id] ?? []).length > 0 && (
                    <div className="mt-3 grid grid-cols-4 gap-2">
                      {(characterReferences[record.id] ?? []).map((reference) => (
                        <a key={reference.id} href={reference.signedUrl} target="_blank" rel="noreferrer" title={reference.name} className="aspect-square overflow-hidden rounded-lg bg-[#202631]">
                          {reference.signedUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={reference.signedUrl} alt={reference.name} className="h-full w-full object-cover" />
                          ) : (
                            <span className="grid h-full place-items-center text-[10px] text-[#7D8694]">Imagem indisponível</span>
                          )}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </section>
      )}

      {dialogOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="record-dialog-title" className="my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-[#181C23] shadow-2xl">
            <header className="flex items-center justify-between border-b border-white/8 px-5 py-4">
              <div>
                <h2 id="record-dialog-title" className="font-semibold">{editing ? "Editar" : "Novo"} — {config.title}</h2>
                <p className="mt-1 text-xs text-[#7D8694]">Salvo na sua conta Supabase</p>
              </div>
              <button type="button" aria-label="Fechar" onClick={() => setDialogOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg text-[#A1A8B3] hover:bg-white/[0.06]">
                <X size={17} />
              </button>
            </header>
            <form key={editing?.id ?? "new"} onSubmit={saveRecord} className="grid gap-4 p-5 sm:grid-cols-2">
              {config.fields.map((field) => {
                const initial = editing?.[field.name];
                const baseClass = "mt-2 min-h-11 w-full rounded-xl border border-white/10 bg-[#202631] px-3 py-2 text-sm text-[#F3F4F6] outline-none focus:border-[#9B6DFF]";
                return (
                  <label key={field.name} className={`block text-sm text-[#C9CDD5] ${field.type === "textarea" ? "sm:col-span-2" : ""}`}>
                    {field.label}{field.required ? " *" : ""}
                    {field.type === "textarea" ? (
                      <textarea name={field.name} required={field.required} defaultValue={String(initial ?? "")} placeholder={field.placeholder} rows={4} className={`${baseClass} resize-y`} />
                    ) : field.type === "select" || field.relation ? (
                      <select name={field.name} required={field.required} defaultValue={String(initial ?? "")} className={baseClass}>
                        <option value="">Não definido</option>
                        {(field.relation ? (related[field.relation] ?? []).map((item) => ({ value: item.id, label: item.name })) : (field.options ?? []).map((item) => ({ value: item, label: item }))).map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    ) : field.type === "boolean" ? (
                      <span className="mt-2 flex min-h-11 items-center gap-2 rounded-xl border border-white/10 bg-[#202631] px-3">
                        <input type="checkbox" name={field.name} defaultChecked={Boolean(initial)} className="accent-[#9B6DFF]" />
                        {field.booleanLabel ?? "Favorito"}
                      </span>
                    ) : field.type === "list" ? (
                      <input name={field.name} type="text" defaultValue={Array.isArray(initial) ? initial.join(", ") : String(initial ?? "")} placeholder={field.placeholder} className={baseClass} />
                    ) : (
                      <input
                        name={field.name}
                        type={field.type ?? "text"}
                        required={field.required}
                        defaultValue={
                          field.type === "date" && typeof initial === "string"
                            ? initial.slice(0, 10)
                            : String(initial ?? field.defaultValue ?? "")
                        }
                        placeholder={field.placeholder}
                        step={field.type === "number" ? "any" : undefined}
                        className={baseClass}
                      />
                    )}
                  </label>
                );
              })}
              {error && (
                <div role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300 sm:col-span-2">
                  <p>{error}</p>
                  {error.includes("Entre na sua conta") && (
                    <Link href="/login" className="mt-1 inline-block font-semibold underline">Ir para o login</Link>
                  )}
                  {error.includes(".env.local") && (
                    <p className="mt-1">As variáveis do arquivo .env.example não são carregadas automaticamente.</p>
                  )}
                </div>
              )}
              <footer className="flex justify-end gap-3 border-t border-white/8 pt-4 sm:col-span-2">
                <button type="button" onClick={() => setDialogOpen(false)} className="h-10 rounded-xl border border-white/10 px-4 text-sm">Cancelar</button>
                <button type="submit" disabled={saving} className="h-10 rounded-xl bg-[#9B6DFF] px-5 text-sm font-semibold disabled:opacity-50">
                  {saving ? "Salvando..." : editing ? "Salvar alterações" : "Criar registro"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
