"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Database, HardDrive, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { withTimeout } from "@/lib/with-timeout";

type DiagnosticStatus = "connected" | "attention" | "error";
type Diagnostic = { name: string; status: DiagnosticStatus; detail: string };

function StatusIcon({ status }: { status: DiagnosticStatus }) {
  if (status === "connected") return <CheckCircle2 size={18} className="text-[#A6D85A]" />;
  if (status === "error") return <XCircle size={18} className="text-[#FF8A8A]" />;
  return <AlertTriangle size={18} className="text-[#F8C15B]" />;
}

export default function SettingsPage() {
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [projectUrl, setProjectUrl] = useState("Não configurada");
  const [projectId, setProjectId] = useState("Não identificado");
  const [checkedAt, setCheckedAt] = useState("");
  const [loading, setLoading] = useState(false);

  const runDiagnostics = useCallback(async () => {
    setLoading(true);
    setCheckedAt(new Date().toLocaleString("pt-BR"));
    try {
      const supabase = createClient();
      if (!supabase) {
        setProjectUrl("Não configurada");
        setProjectId("Não identificado");
        setDiagnostics([
          {
            name: "Supabase",
            status: "error",
            detail: "Credenciais não configuradas. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY no .env.local.",
          },
        ]);
        return;
      }

      const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
      setProjectUrl(url || "Não configurada");
      try {
        setProjectId(new URL(url).hostname.split(".")[0] || "Não identificado");
      } catch {
        setProjectId("Não identificado");
      }

      const checks: Diagnostic[] = [];
      const { data: sessionData, error: authError } = await withTimeout(
        supabase.auth.getSession(),
        "Teste de autenticação",
      );
      if (authError) {
        checks.push({ name: "Autenticação", status: "error", detail: authError.message });
      } else {
        checks.push({
          name: "Autenticação",
          status: sessionData.session ? "connected" : "attention",
          detail: sessionData.session ? "Sessão autenticada ativa." : "Nenhuma sessão autenticada ativa.",
        });
      }

      const { error: databaseError } = await withTimeout(
        supabase.from("channels").select("id", { count: "exact", head: true }),
        "Teste do banco de dados",
      );
      checks.push({
        name: "Banco de dados",
        status: databaseError ? "error" : "connected",
        detail: databaseError ? databaseError.message : "Consulta real à tabela channels concluída.",
      });

      const { data: buckets, error: storageError } = await withTimeout(
        supabase.storage.listBuckets(),
        "Teste do Supabase Storage",
      );
      if (storageError) {
        checks.push({ name: "Supabase Storage", status: "error", detail: storageError.message });
      } else {
        const bucketExists = buckets.some((bucket) => bucket.id === "feranix-assets");
        checks.push({
          name: "Supabase Storage",
          status: bucketExists ? "connected" : "attention",
          detail: bucketExists ? "Bucket privado feranix-assets identificado." : "Bucket feranix-assets não foi identificado.",
        });
      }

      setDiagnostics(checks);
    } catch (diagnosticError) {
      setDiagnostics([
        {
          name: "Diagnóstico",
          status: "error",
          detail: diagnosticError instanceof Error ? diagnosticError.message : "Falha inesperada durante as verificações.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void runDiagnostics(), 0);
    return () => window.clearTimeout(timer);
  }, [runDiagnostics]);

  return (
    <div className="mx-auto max-w-[1500px]">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#9B6DFF]">
            Estúdio pessoal
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Configurações</h1>
          <p className="mt-2 text-sm text-[#A1A8B3]">Diagnóstico local das conexões usadas pelo FERANIX.</p>
        </div>
        <button
          type="button"
          onClick={() => void runDiagnostics()}
          disabled={loading}
          className="flex h-11 items-center justify-center rounded-xl border border-white/10 bg-[#202631] px-4 text-sm font-semibold disabled:opacity-50"
        >
          <RefreshCw size={16} className={`mr-2 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Verificando..." : "Testar conexões"}
        </button>
      </header>

      <div className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
        <section className="rounded-2xl border border-white/8 bg-[#181C23]">
          <header className="flex items-center justify-between border-b border-white/8 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Diagnóstico</h2>
              <p className="mt-1 text-xs text-[#7D8694]">Último teste: {checkedAt || "Aguardando"}</p>
            </div>
            <Database size={18} className="text-[#9B6DFF]" />
          </header>
          {diagnostics.length === 0 ? (
            <div className="grid min-h-52 place-items-center text-sm text-[#A1A8B3]">Executando verificações...</div>
          ) : (
            <div className="divide-y divide-white/8">
              {diagnostics.map((diagnostic) => (
                <article key={diagnostic.name} className="flex items-start gap-3 px-5 py-4">
                  <StatusIcon status={diagnostic.status} />
                  <div>
                    <h3 className="text-sm font-semibold">{diagnostic.name}</h3>
                    <p className="mt-1 break-words text-sm leading-5 text-[#A1A8B3]">{diagnostic.detail}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-5">
          <article className="rounded-2xl border border-white/8 bg-[#181C23] p-5">
            <div className="flex items-center gap-2">
              <Database size={17} className="text-[#398BFF]" />
              <h2 className="text-sm font-semibold">Supabase</h2>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-[#7D8694]">URL</dt>
                <dd className="mt-1 break-all text-[#D8DCE3]">{projectUrl}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#7D8694]">Identificador do projeto</dt>
                <dd className="mt-1 text-[#D8DCE3]">{projectId}</dd>
              </div>
            </dl>
          </article>

          <article className="rounded-2xl border border-white/8 bg-[#181C23] p-5">
            <div className="flex items-center gap-2">
              <HardDrive size={17} className="text-[#398BFF]" />
              <h2 className="text-sm font-semibold">Arquivos</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-[#A1A8B3]">
              Documentos e mídias pessoais são enviados ao bucket privado feranix-assets.
            </p>
          </article>

          <article className="rounded-2xl border border-yellow-400/15 bg-yellow-400/[0.05] p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-[#F8C15B]" />
              <h2 className="text-sm font-semibold">Segurança</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-[#A1A8B3]">
              O SQL do projeto declara políticas RLS por proprietário. A verificação administrativa das políticas remotas ainda não está disponível.
            </p>
          </article>
        </section>
      </div>
    </div>
  );
}
