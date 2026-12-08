import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Brand } from "@/components/StudyNav";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/planos")({
  head: () => ({
    meta: [
      { title: "Planos — Estudaí" },
      {
        name: "description",
        content: "30 dias grátis para estudar com IA, sem cartão nem cobrança automática.",
      },
      { property: "og:title", content: "Planos — Estudaí" },
      {
        property: "og:description",
        content: "30 dias grátis para estudar com IA, sem cartão nem cobrança automática.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Planos,
});

const FREE = [
  "30 dias gratuitos por aluno",
  "10 atividades de IA por dia",
  "Professor, quizzes, flashcards e plano de estudos",
  "Conversa salva na sua conta",
  "Sem cartão e sem cobrança automática",
];
const BASIC = [
  "Professor IA com modelo padrão",
  "Quizzes e flashcards",
  "Conversa salva na sua conta",
];
const PRO = [
  "Tudo do Básico",
  "Professor IA com modelo mais avançado",
  "Plano de estudos personalizado",
  "Histórico dos materiais gerados",
];

function Planos() {
  return (
    <div className="relative min-h-screen bg-background font-sans text-foreground">
      <div className="pointer-events-none absolute inset-0 bg-glow" />
      <header className="relative mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2">
          <Brand />
        </Link>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
          Voltar aos estudos
        </Link>
      </header>
      <main className="relative mx-auto max-w-5xl px-6 pb-20 pt-10 text-center">
        <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">
          30 dias para <span className="text-primary">aprender no seu ritmo</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          O teste começa quando você cria sua conta. Depois de 30 dias, as novas atividades de IA
          ficam pausadas e sua conversa continua disponível. Nenhuma cobrança automática.
        </p>
        <div className="mx-auto mt-12 grid max-w-5xl gap-6 text-left md:grid-cols-3">
          <div className="rounded-lg border border-border bg-card/80 p-6">
            <h2 className="font-display text-xl font-bold">Teste grátis</h2>
            <p className="mt-2">
              <span className="font-display text-4xl font-bold">R$ 0</span>
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {FREE.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="size-4 shrink-0 text-primary" />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              to="/auth"
              className="mt-8 block rounded-md border border-border py-2.5 text-center text-sm font-medium hover:bg-secondary"
            >
              Começar grátis
            </Link>
          </div>
          <div className="rounded-lg border border-border bg-card/80 p-6">
            <h2 className="font-display text-xl font-bold">Básico</h2>
            <p className="mt-2">
              <span className="font-display text-4xl font-bold">R$ 29,90</span>
              <span className="text-muted-foreground">/mês</span>
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {BASIC.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="size-4 shrink-0 text-primary" />
                  {f}
                </li>
              ))}
            </ul>
            <Button
              disabled
              className="mt-8 w-full rounded-md border border-border py-2.5 text-sm font-medium opacity-60"
            >
              Assinatura em breve
            </Button>
          </div>
          <div className="rounded-lg border border-primary/60 bg-card p-6 shadow-[0_0_60px_-20px_var(--primary)]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">Pro</h2>
              <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                Mais popular
              </span>
            </div>
            <p className="mt-2">
              <span className="font-display text-4xl font-bold">R$ 79,90</span>
              <span className="text-muted-foreground">/mês</span>
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {PRO.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="size-4 shrink-0 text-primary" />
                  {f}
                </li>
              ))}
            </ul>
            <Button
              disabled
              className="mt-8 w-full rounded-md bg-primary py-2.5 text-sm font-medium text-primary-foreground opacity-60"
            >
              Assinatura em breve
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
