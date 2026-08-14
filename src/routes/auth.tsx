import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Footer } from "@/components/Footer";
import { isDemoMode } from "@/lib/app-mode";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { next?: string } => {
    const next =
      typeof s.next === "string" && s.next.startsWith("/") && !s.next.startsWith("//")
        ? s.next
        : undefined;
    return next ? { next } : {};
  },
  head: () => ({
    meta: [
      { title: "Entrar — Consult Agenda Fácil" },
      { name: "description", content: "Acesso ao painel administrativo." },
      { property: "og:title", content: "Entrar — Consult Agenda Fácil" },
      { property: "og:description", content: "Acesso ao painel administrativo." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [mode, setMode] = useState<"login" | "recover" | "signup">("login");
  const [sent, setSent] = useState(false);

  const ADMIN_EMAIL = "consultai.contato@gmail.com";

  const goNext = () => {
    if (next) {
      window.location.href = next;
      return;
    }
    navigate({ to: "/admin", replace: true });
  };

  useEffect(() => {
    if (isDemoMode()) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        if (next) window.location.href = next;
        else navigate({ to: "/admin", replace: true });
      }
    });
  }, [navigate, next]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    if (isDemoMode()) {
      setBusy(false);
      goNext();
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    goNext();
  };

  const signup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    if (email.trim().toLowerCase() !== ADMIN_EMAIL) {
      setBusy(false);
      setErr("Somente o e-mail administrativo pode criar acesso.");
      return;
    }
    const { error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: next ? `${window.location.origin}${next}` : window.location.origin,
      },
    });
    if (error) {
      setBusy(false);
      setErr(error.message);
      return;
    }
    const { error: err2 } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setBusy(false);
    if (err2) {
      setErr(err2.message);
      return;
    }
    goNext();
  };

  const recover = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--cream)]">
      <main className="flex-1 grid place-items-center px-5 py-10">
        <div className="w-full max-w-md card-soft">
          <h1 className="text-2xl font-extrabold text-[var(--forest-deep)]">
            {mode === "login"
              ? "Entrar no painel"
              : mode === "signup"
                ? "Criar acesso administrativo"
                : "Recuperar acesso"}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            {mode === "login"
              ? "Uso restrito ao estabelecimento e à Consult AI."
              : mode === "signup"
                ? "Disponível apenas para consultai.contato@gmail.com. Defina a senha do primeiro acesso."
                : "Enviaremos um link seguro para definir uma nova senha."}
          </p>

          {mode === "login" ? (
            <form onSubmit={submit} className="mt-6 space-y-4">
              {isDemoMode() && (
                <button type="submit" className="btn-primary w-full">
                  Entrar como administrador de demonstração
                </button>
              )}
              <div>
                <label className="text-sm font-semibold">E-mail</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
                />
              </div>
              <div>
                <label className="text-sm font-semibold">Senha</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
                />
              </div>
              {err && <p className="text-sm text-[var(--destructive)] font-semibold">{err}</p>}
              <button disabled={busy} className="btn-primary w-full disabled:opacity-50">
                {busy ? "Entrando…" : "Entrar"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setErr(null);
                  setEmail(ADMIN_EMAIL);
                }}
                className="w-full text-sm underline text-[var(--forest-deep)]"
              >
                Primeiro acesso — criar senha de administrador
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("recover");
                  setErr(null);
                }}
                className="w-full text-sm underline text-[var(--forest-deep)]"
              >
                Esqueci minha senha
              </button>
            </form>
          ) : mode === "signup" ? (
            <form onSubmit={signup} className="mt-6 space-y-4">
              <div>
                <label className="text-sm font-semibold">E-mail administrativo</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
                />
              </div>
              <div>
                <label className="text-sm font-semibold">Crie uma senha (mín. 8 caracteres)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
                />
              </div>
              {err && <p className="text-sm text-[var(--destructive)] font-semibold">{err}</p>}
              <button disabled={busy} className="btn-primary w-full disabled:opacity-50">
                {busy ? "Criando…" : "Criar acesso e entrar"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErr(null);
                }}
                className="w-full text-sm underline text-[var(--forest-deep)]"
              >
                Voltar ao login
              </button>
            </form>
          ) : sent ? (
            <div className="mt-6 space-y-4">
              <p className="text-sm">
                Se este e-mail tiver acesso administrativo, enviamos um link de redefinição.
                Verifique a caixa de entrada e o spam.
              </p>
              <button
                onClick={() => {
                  setMode("login");
                  setSent(false);
                }}
                className="btn-outline w-full"
              >
                Voltar ao login
              </button>
            </div>
          ) : (
            <form onSubmit={recover} className="mt-6 space-y-4">
              <div>
                <label className="text-sm font-semibold">E-mail administrativo</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
                />
              </div>
              {err && <p className="text-sm text-[var(--destructive)] font-semibold">{err}</p>}
              <button disabled={busy} className="btn-primary w-full disabled:opacity-50">
                {busy ? "Enviando…" : "Enviar link de redefinição"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErr(null);
                }}
                className="w-full text-sm underline text-[var(--forest-deep)]"
              >
                Voltar ao login
              </button>
            </form>
          )}

          <p className="mt-4 text-xs text-[var(--muted-foreground)]">
            Somente o e-mail administrativo pode criar acesso. Avise quando concluir para eu
            bloquear novos cadastros.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
