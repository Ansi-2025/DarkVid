"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CirclePlay,
  FolderPlus,
  Library,
  ScrollText,
  UserRoundPlus,
  UsersRound,
  FolderKanban,
  Clock3,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { withTimeout } from "@/lib/with-timeout";

const metricDefinitions = [
  { key: "characters", label: "Personagens", icon: UsersRound, color: "#9B6DFF" },
  { key: "projects", label: "Projetos em andamento", icon: FolderKanban, color: "#398BFF" },
  { key: "scripts", label: "Roteiros", icon: ScrollText, color: "#91C83E" },
  { key: "publications", label: "Vídeos publicados", icon: CirclePlay, color: "#F59E0B" },
];

const quickActions = [
  { label: "Novo projeto", href: "/projetos", icon: FolderPlus, tone: "purple" },
  { label: "Novo personagem", href: "/personagens", icon: UserRoundPlus, tone: "blue" },
  { label: "Novo roteiro", href: "/roteiros", icon: ScrollText, tone: "green" },
  { label: "Ferramentas de produção", href: "/ferramentas", icon: Library, tone: "blue" },
];

export default function DashboardPage() {
  const [counts, setCounts] = useState<Record<string, number | null>>({
    characters: null,
    projects: null,
    scripts: null,
    publications: null,
  });
  const [dashboardError, setDashboardError] = useState("");
  const [recentProjects, setRecentProjects] = useState<Array<{ id: string; name: string; status: string }>>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);

  const loadCounts = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) {
      setDashboardError("Configure o Supabase para carregar os indicadores reais.");
      setProjectsLoaded(true);
      return;
    }

    try {
      const tables = ["characters", "projects", "scripts", "publications"] as const;
      const results = await Promise.all(
        tables.map(async (table) => {
          let query = supabase
            .from(table)
            .select("id", { count: "exact", head: true });
          if (table === "projects") query = query.neq("status", "arquivado");
          const { count, error } = await withTimeout(query, `Contagem de ${table}`);
          return { table, count, error };
        }),
      );
      setCounts((current) => ({
        ...current,
        ...Object.fromEntries(results.map(({ table, count, error }) => [table, error ? null : count ?? 0])),
      }));
      const failures = results.filter((result) => result.error).map((result) => result.error?.message);

      const { data: projects, error: projectsError } = await withTimeout(
        supabase
          .from("projects")
          .select("id, name, status")
          .neq("status", "arquivado")
          .order("updated_at", { ascending: false })
          .limit(4),
        "Carregamento dos projetos recentes",
      );
      if (projectsError) {
        failures.push(projectsError.message);
      } else {
        setRecentProjects(projects ?? []);
      }
      setDashboardError(failures.length ? failures.join(" · ") : "");
    } catch (loadError) {
      setDashboardError(loadError instanceof Error ? loadError.message : "Não foi possível carregar o dashboard.");
    } finally {
      setProjectsLoaded(true);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void loadCounts(), 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadCounts]);

  const metrics = metricDefinitions.map((definition) => ({
    ...definition,
    value: counts[definition.key],
  }));

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#9B6DFF]">
            Estúdio pessoal
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Visão geral da produção</h1>
        </div>
        <Link
          href="/projetos"
          className="flex h-11 items-center justify-center rounded-xl bg-[#9B6DFF] px-4 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(155,109,255,.18)] transition hover:bg-[#A87DFF]"
        >
          <FolderPlus size={17} className="mr-2" />
          Novo projeto
        </Link>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className="rounded-2xl border border-white/8 bg-[#202631] p-5 shadow-[0_12px_30px_rgba(0,0,0,.10)]"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-[#A1A8B3]">{metric.label}</p>
                  <p className="mt-3 text-3xl font-semibold">{metric.value ?? "—"}</p>
                </div>
                <div
                  className="grid h-10 w-10 place-items-center rounded-xl"
                  style={{ backgroundColor: `${metric.color}18`, color: metric.color }}
                >
                  <Icon size={19} />
                </div>
              </div>
            </div>
          );
        })}
      </section>
      {dashboardError && (
        <p role="alert" className="mt-4 rounded-xl border border-yellow-400/20 bg-yellow-400/10 px-4 py-3 text-sm text-[#F8C15B]">
          Não foi possível carregar todos os indicadores: {dashboardError}
        </p>
      )}

      <section className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_.75fr]">
        <div className="rounded-2xl border border-white/8 bg-[#181C23]">
          <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Fluxo de produção</h2>
              <p className="mt-1 text-xs text-[#7D8694]">
                {projectsLoaded ? `${recentProjects.length} projeto(s) recente(s)` : "Carregando projetos"}
              </p>
            </div>
            <Clock3 size={18} className="text-[#7D8694]" />
          </div>
          {recentProjects.length ? (
            <div className="divide-y divide-white/8">
              {recentProjects.map((project) => (
                <Link
                  key={project.id}
                  href="/projetos"
                  className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-white/[0.03]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{project.name}</p>
                    <p className="mt-1 text-xs text-[#7D8694]">{project.status.replaceAll("_", " ")}</p>
                  </div>
                  <ArrowRight size={15} className="shrink-0 text-[#7D8694]" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid min-h-56 place-items-center px-6 text-center">
              <div>
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-white/8 bg-[#202631] text-[#9B6DFF]">
                  <FolderKanban size={24} />
                </div>
                <h3 className="mt-4 text-sm font-semibold">Comece seu primeiro projeto</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#A1A8B3]">
                  Defina personagem, canal e objetivo para iniciar o fluxo guiado de produção.
                </p>
                <Link
                  href="/projetos"
                  className="mt-4 inline-flex items-center text-sm font-semibold text-[#A88AFD]"
                >
                  Criar projeto
                  <ArrowRight size={15} className="ml-1.5" />
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/8 bg-[#181C23]">
          <div className="border-b border-white/8 px-5 py-4">
            <h2 className="text-sm font-semibold">Acesso rápido</h2>
          </div>
          <div className="p-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              const tones: Record<string, string> = {
                purple: "bg-[#9B6DFF]/12 text-[#A88AFD]",
                blue: "bg-[#398BFF]/12 text-[#64A3FF]",
                green: "bg-[#91C83E]/12 text-[#A6D85A]",
              };
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className="flex h-12 items-center rounded-xl px-2 text-sm text-[#C9CDD5] transition hover:bg-white/[0.04]"
                >
                  <div className={`grid h-9 w-9 place-items-center rounded-lg ${tones[action.tone]}`}>
                    <Icon size={17} />
                  </div>
                  <span className="ml-3">{action.label}</span>
                  <ArrowRight size={15} className="ml-auto mr-1 text-[#686F7B]" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link href="/ferramentas" className="flex items-center rounded-2xl border border-white/8 bg-[#181C23] p-4 transition hover:bg-[#202631]">
          <Library size={18} className="text-[#398BFF]" />
          <div className="ml-3">
            <p className="text-xs text-[#7D8694]">Ferramentas</p>
            <p className="mt-1 text-sm font-semibold">Gerencie seu catálogo</p>
          </div>
          <ArrowRight size={15} className="ml-auto text-[#686F7B]" />
        </Link>
        <Link href="/publicacoes" className="flex items-center rounded-2xl border border-white/8 bg-[#181C23] p-4 transition hover:bg-[#202631]">
          <Clock3 size={18} className="text-[#9B6DFF]" />
          <div className="ml-3">
            <p className="text-xs text-[#7D8694]">Publicações</p>
            <p className="mt-1 text-sm font-semibold">Acompanhe seus vídeos</p>
          </div>
          <ArrowRight size={15} className="ml-auto text-[#686F7B]" />
        </Link>
      </section>
    </div>
  );
}
