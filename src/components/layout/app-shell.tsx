"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Blocks,
  BookOpen,
  ChevronLeft,
  Clapperboard,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Library,
  Menu,
  MessageSquareText,
  Image,
  Sparkles,
  Settings,
  UserRound,
  X,
} from "lucide-react";

const primaryNavigation = [
  { name: "Assistente IA", href: "/ia", icon: Sparkles },
  { name: "Meus Projetos", href: "/projetos", icon: FolderKanban },
  { name: "Referências Visuais", href: "/arquivos", icon: Image },
  { name: "Ferramentas", href: "/ferramentas", icon: Library },
  { name: "Biblioteca de Prompts", href: "/prompts", icon: Clapperboard },
  { name: "Publicações", href: "/publicacoes", icon: MessageSquareText },
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
];

const secondaryNavigation = [
  { name: "Personagens", href: "/personagens", icon: UserRound },
  { name: "Canais", href: "/canais", icon: Blocks },
  { name: "Roteiros", href: "/roteiros", icon: FileText },
  { name: "Storyboard", href: "/storyboard", icon: Clapperboard },
  { name: "Conhecimento", href: "/conhecimento", icon: BookOpen },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === "/login" || pathname.startsWith("/studio/editor/")) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex border-r border-white/8 bg-[#171A20] transition-[width,transform] duration-300 ${
          collapsed ? "w-[76px]" : "w-[248px]"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
      >
        <div className="flex w-full flex-col">
          <div className="flex h-[72px] items-center border-b border-white/8 px-5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#9B6DFF] to-[#398BFF] text-sm font-bold shadow-[0_8px_24px_rgba(155,109,255,.22)]">
              F
            </div>
            {!collapsed && (
              <div className="ml-3 min-w-0">
                <div className="text-[13px] font-bold tracking-[0.18em]">FERANIX</div>
                <div className="mt-0.5 text-[10px] text-[#A1A8B3]">DARK VIDEOS</div>
              </div>
            )}
            <button
              type="button"
              aria-label="Fechar menu"
              onClick={() => setMobileOpen(false)}
              className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-[#A1A8B3] lg:hidden"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4">
            <div className="space-y-1">
              {primaryNavigation.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.name : undefined}
                    className={`group flex h-11 items-center rounded-xl px-3 text-sm transition ${
                      active
                        ? "bg-[#252B36] text-white shadow-[inset_3px_0_0_#9B6DFF]"
                        : "text-[#A1A8B3] hover:bg-white/[0.04] hover:text-[#F3F4F6]"
                    }`}
                  >
                    <Icon
                      size={18}
                      className={active ? "text-[#A88AFD]" : "text-[#7D8694]"}
                    />
                    {!collapsed && <span className="ml-3">{item.name}</span>}
                  </Link>
                );
              })}
              <div className="my-3 border-t border-white/8" />
              {!collapsed && (
                <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#686F7B]">
                  Apoio à produção
                </p>
              )}
              {secondaryNavigation.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.name : undefined}
                    className={`group flex h-11 items-center rounded-xl px-3 text-sm transition ${
                      active
                        ? "bg-[#252B36] text-white shadow-[inset_3px_0_0_#9B6DFF]"
                        : "text-[#A1A8B3] hover:bg-white/[0.04] hover:text-[#F3F4F6]"
                    }`}
                  >
                    <Icon
                      size={18}
                      className={active ? "text-[#A88AFD]" : "text-[#7D8694]"}
                    />
                    {!collapsed && <span className="ml-3">{item.name}</span>}
                  </Link>
                );
              })}
            </div>
          </nav>

          <div className="border-t border-white/8 p-3">
            <Link
              href="/configuracoes"
              className="flex h-11 items-center rounded-xl px-3 text-sm text-[#A1A8B3] hover:bg-white/[0.04]"
            >
              <Settings size={18} />
              {!collapsed && <span className="ml-3">Configurações</span>}
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((value) => !value)}
              className="mt-1 hidden h-9 w-full items-center justify-center rounded-lg text-[#7D8694] hover:bg-white/[0.04] lg:flex"
              aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            >
              <ChevronLeft
                size={17}
                className={`transition-transform ${collapsed ? "rotate-180" : ""}`}
              />
            </button>
          </div>
        </div>
      </aside>

      <div
        className={`min-h-screen transition-[padding] duration-300 ${
          collapsed ? "lg:pl-[76px]" : "lg:pl-[248px]"
        }`}
      >
        <header className="sticky top-0 z-30 flex h-[72px] items-center border-b border-white/8 bg-[#101216]/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="mr-3 grid h-10 w-10 place-items-center rounded-xl border border-white/8 bg-[#181C23] lg:hidden"
            aria-label="Abrir menu"
          >
            <Menu size={19} />
          </button>
          <div className="hidden items-center gap-2 text-xs text-[#7D8694] sm:flex">
            <span>FERANIX</span>
            <span>/</span>
            <span className="text-[#C9CDD5]">Estúdio pessoal</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="ml-1 grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#202631] to-[#2B3240] text-xs font-semibold ring-1 ring-white/10">
              FD
            </div>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
