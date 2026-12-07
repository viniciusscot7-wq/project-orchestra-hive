import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useStudent } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Brand } from "@/components/StudyNav";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Recuperar senha — Estudaí" },
      { name: "description", content: "Recupere o acesso à sua conta de estudos." },
      { property: "og:title", content: "Recuperar senha — Estudaí" },
      { property: "og:description", content: "Volte a estudar com a sua conversa salva." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Reset,
});
function Reset() {
  const { user } = useStudent();
  const [value, setValue] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = user
      ? await supabase.auth.updateUser({ password: value })
      : await supabase.auth.resetPasswordForEmail(value, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
    setNotice(
      error
        ? "Não foi possível concluir. Tente novamente."
        : user
          ? "Senha alterada. Você já pode voltar aos estudos."
          : "Se a conta existir, você receberá um e-mail com o link para criar uma nova senha.",
    );
    setBusy(false);
  }
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-background px-6">
      <Brand />
      <section className="w-full max-w-sm">
        <h1 className="font-display text-2xl font-bold">
          {user ? "Nova senha" : "Recuperar senha"}
        </h1>
        <form onSubmit={(e) => void submit(e)} className="mt-5 space-y-4">
          <Input
            aria-label={user ? "Nova senha" : "E-mail"}
            type={user ? "password" : "email"}
            required
            minLength={user ? 8 : 1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Button className="w-full" disabled={busy} type="submit">
            {busy ? "Aguarde…" : user ? "Salvar senha" : "Enviar link"}
          </Button>
        </form>
        {notice && (
          <p role="status" className="mt-4 text-sm text-muted-foreground">
            {notice}
          </p>
        )}
        <Link to="/auth" className="mt-6 block text-sm text-primary">
          Voltar à entrada
        </Link>
      </section>
    </main>
  );
}
