import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  MessageCircle,
  ListChecks,
  Layers,
  CalendarDays,
  ArrowUpRight,
  ArrowRight,
} from "lucide-react";
import { ToolShell, inputCls } from "@/components/StudyNav";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Estudaí — Seu espaço de estudos com IA" },
      {
        name: "description",
        content:
          "Professor de IA, quizzes, flashcards e planos de estudo para adolescentes e adultos. Comece com 30 dias grátis.",
      },
      { property: "og:title", content: "Estudaí — Seu espaço de estudos com IA" },
      { property: "og:description", content: "Aprenda, pratique e revise no seu ritmo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});
const tools = [
  {
    to: "/professor",
    title: "Entender",
    subtitle: "Professor de IA",
    icon: MessageCircle,
    token: "text-primary",
    note: "Uma dúvida, um novo começo.",
  },
  {
    to: "/quiz",
    title: "Praticar",
    subtitle: "Quizzes e simulados",
    icon: ListChecks,
    token: "text-chart-3",
    note: "Conhecimento que vira acerto.",
  },
  {
    to: "/flashcards",
    title: "Revisar",
    subtitle: "Flashcards",
    icon: Layers,
    token: "text-chart-4",
    note: "O essencial, sempre na memória.",
  },
  {
    to: "/plano",
    title: "Organizar",
    subtitle: "Plano de estudos",
    icon: CalendarDays,
    token: "text-accent",
    note: "Seu objetivo, um passo por vez.",
  },
] as const;
function Home() {
  const [topic, setTopic] = useState("");
  const navigate = useNavigate();
  return (
    <ToolShell title="Estudaí" subtitle="Aprender não tem idade. Qual é o seu próximo passo?">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (topic.trim()) void navigate({ to: "/professor", search: { topic: topic.trim() } });
        }}
        className="flex items-center gap-2 border-b border-border pb-6"
      >
        <input
          aria-label="O que você quer estudar?"
          maxLength={300}
          className={`${inputCls} h-12`}
          placeholder="O que você quer estudar hoje?"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />
        <Button
          type="submit"
          className="size-12 shrink-0"
          aria-label="Estudar tema"
          disabled={!topic.trim()}
        >
          <ArrowRight />
        </Button>
      </form>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {tools.map((tool) => (
          <Link
            key={tool.to}
            to={tool.to}
            className="group rounded-lg border border-border bg-card p-6 transition-colors hover:border-primary/50"
          >
            <div className="flex items-center justify-between">
              <tool.icon className={`size-7 ${tool.token}`} />
              <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-primary" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold">{tool.title}</h2>
            <p className="mt-1 text-sm font-medium">{tool.subtitle}</p>
            <p className="mt-3 text-sm text-muted-foreground">{tool.note}</p>
          </Link>
        ))}
      </div>
      <section className="mt-10 border-t border-border pt-6">
        <h2 className="text-sm font-medium text-muted-foreground">Comece por um assunto</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            "Matemática",
            "Português",
            "Ciências",
            "Inglês",
            "ENEM",
            "Concursos",
            "Programação",
          ].map((subject) => (
            <Button
              key={subject}
              variant="outline"
              onClick={() =>
                void navigate({ to: "/professor", search: { topic: `Quero estudar ${subject}.` } })
              }
            >
              {subject}
            </Button>
          ))}
        </div>
      </section>
    </ToolShell>
  );
}
