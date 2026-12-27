"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { withTimeout } from "@/lib/with-timeout";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    if (!supabase) {
      setError("Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.");
      setLoading(false);
      return;
    }

    try {
      const result = await withTimeout(
        mode === "login"
          ? supabase.auth.signInWithPassword({ email, password })
          : supabase.auth.signUp({ email, password }),
        "Autenticação",
      );

      if (result.error) {
        setError(result.error.message);
        return;
      }

      if (mode === "signup") {
        setError("Conta criada. Confira seu e-mail ou entre com a senha cadastrada.");
        setMode("login");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Não foi possível concluir o login.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-white/8 bg-[#181C23] p-6"
      >
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9B6DFF]">
            FERANIX
          </p>
          <h1 className="mt-2 text-2xl font-semibold">Acessar estúdio</h1>
        </div>

        <label className="block text-sm text-[#C9CDD5]">
          E-mail
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#202631] px-3 outline-none focus:border-[#9B6DFF]"
          />
        </label>

        <label className="mt-4 block text-sm text-[#C9CDD5]">
          Senha
          <input
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#202631] px-3 outline-none focus:border-[#9B6DFF]"
          />
        </label>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 h-11 w-full rounded-xl bg-[#9B6DFF] text-sm font-semibold disabled:opacity-60"
        >
          {loading
            ? "Processando..."
            : mode === "login"
              ? "Entrar"
              : "Criar conta"}
        </button>
        <button
          type="button"
          onClick={() => {
            setError("");
            setMode((current) => (current === "login" ? "signup" : "login"));
          }}
          className="mt-3 h-10 w-full text-sm text-[#A88AFD]"
        >
          {mode === "login" ? "Criar uma conta" : "Já tenho uma conta"}
        </button>
      </form>
    </main>
  );
}
