import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useStudent } from "@/lib/auth-context";
import { Brand } from "@/components/StudyNav";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar na sua conta — Estudaí" },
      {
        name: "description",
        content: "Crie sua conta para estudar com IA por 30 dias grátis e salvar suas dúvidas.",
      },
      { property: "og:title", content: "Entrar na sua conta — Estudaí" },
      { property: "og:description", content: "Sua conversa e seus estudos, em qualquer aparelho." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) =>
    typeof s["next"] === "string" ? { next: s["next"] } : {},
  component: Auth,
});
const destinations = ["/", "/professor", "/quiz", "/flashcards", "/plano"] as const;
function safeDestination(value: string) {
  return destinations.find((path) => path === value) ?? "/professor";
}

function Auth() {
  const { user, loading } = useStudent();
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (loading || !user) return;
    const destination = safeDestination(
      sessionStorage.getItem("study-auth-next") ?? next ?? "/professor",
    );
    sessionStorage.removeItem("study-auth-next");
    void navigate({ to: destination, replace: true });
  }, [user, loading, navigate, next]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    sessionStorage.setItem("study-auth-next", safeDestination(next ?? "/professor"));
    const result = signup
      ? await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error)
      setError(
        signup
          ? "Não foi possível criar a conta. Confira os dados e tente novamente."
          : "E-mail ou senha inválidos, ou e-mail ainda não confirmado.",
      );
    else if (signup && !result.data.session)
      setNotice("Confira seu e-mail e confirme a conta para começar.");
    setBusy(false);
  }
  async function social(provider: "google" | "lovable") {
    setBusy(true);
    setError("");
    sessionStorage.setItem("study-auth-next", safeDestination(next ?? "/professor"));
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth`,
      });
      if (result.error) setError("Não foi possível entrar. Tente novamente.");
    } catch {
      setError("Não foi possível entrar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-12">
      <Link
        to="/"
        aria-label="Voltar para o início"
        className="absolute left-4 top-4 flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
      >
        <ArrowLeft className="size-5" /> Voltar
      </Link>
      <Link to="/" className="mb-8">
        <Brand />
      </Link>
      <section className="w-full max-w-sm">
        <h1 className="font-display text-3xl font-bold">
          {signup ? "Comece a aprender." : "Bom ter você aqui."}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          30 dias grátis · sem cartão · sem cobrança automática
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <Button variant={signup ? "ghost" : "secondary"} onClick={() => setSignup(false)}>
            Entrar
          </Button>
          <Button variant={signup ? "secondary" : "ghost"} onClick={() => setSignup(true)}>
            Criar conta
          </Button>
        </div>
        <div className="mt-5 grid gap-3">
          <Button
            className="google-signin h-11"
            variant="outline"
            disabled={busy}
            onClick={() => void social("google")}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4.5">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            Continuar com Google
          </Button>
          <Button
            className="h-11"
            variant="outline"
            disabled={busy}
            onClick={() => void social("lovable")}
          >
            <LovableMark />
            Continuar com Lovable
          </Button>
        </div>
        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          ou com e-mail
          <span className="h-px flex-1 bg-border" />
        </div>
        <form className="space-y-4" onSubmit={(e) => void submit(e)}>
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button className="h-11 w-full" disabled={busy} type="submit">
            {busy ? "Aguarde…" : signup ? "Criar minha conta" : "Entrar na conta"}
          </Button>
        </form>
        {error && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-4 text-sm text-primary">
            {notice}
          </p>
        )}
        <Link to="/reset-password" className="mt-5 block text-center text-sm text-muted-foreground">
          Esqueci minha senha
        </Link>
      </section>
    </main>
  );
}
