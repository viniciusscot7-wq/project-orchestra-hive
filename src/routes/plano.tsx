import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useStudent } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { LoaderCircle, Check } from "lucide-react";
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
  const [done, setDone] = useState<Set<string>>(new Set());
  const { user } = useStudent();
  useEffect(() => {
    if (!user) return;
    void supabase
      .from("study_plans")
      .select("plan,done")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        const saved = data ? planSchema.safeParse(data.plan) : null;
        if (data && saved?.success) {
          setPlan(saved.data);
          setDone(new Set(data.done));
        }
      });
  }, [user]);
  async function save(next: StudyPlan, nextDone: Set<string>) {
    if (!user) return;
    const { error: saveError } = await supabase.from("study_plans").upsert({
      user_id: user.id,
      plan: next,
      done: [...nextDone],
      updated_at: new Date().toISOString(),
    });
    if (saveError) setError("Não foi possível salvar seu progresso.");
  }
  const total = plan?.weeks.reduce((n, w) => n + w.tasks.length, 0) ?? 0;
  function toggle(key: string) {
    const next = new Set(done);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setDone(next);
    if (plan) void save(plan, next);
  }

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProgress(0);
    setError("");
    setPlan(null);
    setDone(new Set());
    try {
      const fresh = planSchema.parse(
        await generateStudy({ kind: "plan", topic, level, count: weeks, extra }, setProgress),
      );
      setPlan(fresh);
      await save(fresh, new Set());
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
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold">{plan.title}</h2>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <div
                className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"
                role="progressbar"
                aria-label="Progresso do plano"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={done.size}
              >
                <div
                  className="h-full bg-primary transition-[width]"
                  style={{ width: `${total ? (done.size / total) * 100 : 0}%` }}
                />
              </div>
              <span className="shrink-0">
                {done.size} de {total} tarefas
              </span>
            </div>
          </div>
          <ol className="relative space-y-4 border-l border-border pl-6">
            {plan.weeks.map((w) => {
              const finished = w.tasks.filter((_, i) => done.has(`${w.week}-${i}`)).length;
              const complete = finished === w.tasks.length;
              return (
                <li key={w.week} className="relative">
                  <span
                    className={`absolute -left-[33px] top-5 grid size-4 place-items-center rounded-full border ${complete ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}
                  >
                    {complete && <Check className="size-3" />}
                  </span>
                  <div className="rounded-lg border border-border bg-card/70 p-5">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-xs font-medium uppercase tracking-wider text-primary">
                        Semana {w.week}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        {finished}/{w.tasks.length}
                      </span>
                    </div>
                    <p className="mt-1 font-medium">{w.focus}</p>
                    <ul className="mt-3 space-y-1">
                      {w.tasks.map((t, i) => {
                        const key = `${w.week}-${i}`;
                        const checked = done.has(key);
                        return (
                          <li key={key}>
                            <label className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-secondary/60">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggle(key)}
                                className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                              />
                              <span className={checked ? "text-muted-foreground line-through" : ""}>
                                {t}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </ToolShell>
  );
}
