import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { LoaderCircle } from "lucide-react";
import { generateStudy, planSchema, type StudyPlan } from "@/lib/study";
import { ToolShell, LEVELS, inputCls, type Level } from "@/components/StudyNav";

export const Route = createFileRoute("/plano")({
  head: () => ({
    meta: [
      { title: "Plano de estudos com IA — Estudaí" },
      {
        name: "description",
        content: "Monte um cronograma semanal para o ENEM, concursos ou qualquer objetivo.",
      },
      { property: "og:title", content: "Plano de estudos com IA — Estudaí" },
      {
        property: "og:description",
        content: "Monte um cronograma semanal para o ENEM, concursos ou qualquer objetivo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Plano,
});

function Plano() {
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<Level>("medio");
  const [weeks, setWeeks] = useState(4);
  const [extra, setExtra] = useState("");
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProgress(0);
    setError("");
    setPlan(null);
    try {
      setPlan(
        planSchema.parse(
          await generateStudy({ kind: "plan", topic, level, count: weeks, extra }, setProgress),
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ToolShell title="Plano de estudos" subtitle="Seu próximo objetivo, uma semana de cada vez.">
      <form onSubmit={start} className="grid gap-3">
        <input
          aria-label="Objetivo"
          required
          minLength={2}
          maxLength={300}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Ex.: passar no ENEM, concurso do INSS, aprender inglês"
          className={inputCls}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <select
            aria-label="Nível"
            value={level}
            onChange={(e) => setLevel(e.target.value as Level)}
            className={inputCls}
          >
            {LEVELS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Duração"
            value={weeks}
            onChange={(e) => setWeeks(Number(e.target.value))}
            className={inputCls}
          >
            {[4, 8, 12].map((n) => (
              <option key={n} value={n}>
                {n} semanas
              </option>
            ))}
          </select>
        </div>
        <input
          aria-label="Tempo disponível"
          maxLength={500}
          value={extra}
          onChange={(e) => setExtra(e.target.value)}
          placeholder="Tempo disponível (ex.: 2h por dia, só à noite)"
          className={inputCls}
        />
        <Button type="submit" disabled={busy}>
          {busy ? "Montando…" : "Montar plano"}
        </Button>
      </form>
      {busy && (
        <p role="status" className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 motion-safe:animate-spin" />
          {progress > 0 ? "Preparando o material…" : "Pensando no seu tema…"}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}
      {plan && (
        <div className="mt-8 space-y-4">
          <h2 className="font-display text-2xl font-bold">{plan.title}</h2>
          {plan.weeks.map((w) => (
            <div key={w.week} className="rounded-lg border border-border bg-card/70 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-primary">
                Semana {w.week}
              </p>
              <p className="mt-1 font-medium">{w.focus}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {w.tasks.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </ToolShell>
  );
}
