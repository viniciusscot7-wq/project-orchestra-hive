import { StudentAccount, TrialNotice } from "./StudentAccount";
import { Link } from "@tanstack/react-router";
import {
  MessageCircle,
  ListChecks,
  Layers,
  CalendarDays,
  Timer,
  NotebookPen,
  Repeat,
  BarChart3,
  Home,
} from "lucide-react";

const LINKS = [
  { to: "/", label: "Início", icon: Home },
  { to: "/professor", label: "Professor IA", icon: MessageCircle },
  { to: "/quiz", label: "Quizzes", icon: ListChecks },
  { to: "/simulado", label: "Simulado", icon: Timer },
  { to: "/flashcards", label: "Flashcards", icon: Layers },
  { to: "/revisao", label: "Revisão do dia", icon: Repeat },
  { to: "/erros", label: "Caderno de erros", icon: NotebookPen },
  { to: "/plano", label: "Plano de estudos", icon: CalendarDays },
  { to: "/desempenho", label: "Desempenho", icon: BarChart3 },
] as const;

export function Brand() {
  return (
    <div className="flex items-center gap-2">
      <img src="/study-mark.svg" alt="" className="size-8" />
      <span className="font-display text-lg font-bold">Estudaí</span>
    </div>
  );
}

export function StudyNav() {
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {LINKS.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: true }}
          className="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
          activeProps={{ className: "bg-sidebar-accent text-foreground ring-1 ring-primary/40" }}
        >
          <Icon className="size-4" /> {label}
        </Link>
      ))}
    </nav>
  );
}

export function ToolShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background font-sans text-foreground md:flex">
      <aside className="flex shrink-0 flex-col gap-4 border-b border-sidebar-border bg-sidebar p-4 md:h-dvh md:w-64 md:border-r md:border-b-0 md:sticky md:top-0">
        <Brand />
        <StudyNav />
        <StudentAccount />
        <Link
          to="/planos"
          className="rounded-md bg-primary px-3 py-2 text-center text-sm font-medium text-primary-foreground md:mt-auto md:block"
        >
          Ver planos
        </Link>
      </aside>
      <main className="relative min-w-0 flex-1">
        <TrialNotice />
        <div className="pointer-events-none absolute inset-0 bg-glow" />
        <div className="relative mx-auto max-w-4xl px-6 py-10">
          <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
          <p className="mt-2 text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}

export { LEVELS, inputCls, type Level } from "@/lib/study-ui";

export function SignInCard({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-border bg-card/70 p-6 text-center">
      <p className="text-sm text-muted-foreground">{message}</p>
      <Link
        to="/auth"
        className="mt-4 inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
      >
        Entrar / criar conta
      </Link>
    </div>
  );
}
