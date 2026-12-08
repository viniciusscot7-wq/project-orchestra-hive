import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { LoaderCircle, Timer } from "lucide-react";
import { ToolShell } from "@/components/StudyNav";
import { ExamModePicker, useExamMode } from "@/components/ExamMode";
import { LEVELS, inputCls, type Level } from "@/lib/study-ui";
import { getExam } from "@/lib/exams";
import {
  formatDuration,
  generateStudy,
  simuladoSchema,
  simuladoSeconds,
  type Simulado,
} from "@/lib/study";
import { recordActivity, saveErrors } from "@/lib/study-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/simulado")({
  head: () => ({
    meta: [
      { title: "Simulado cronometrado com IA — Estudaí" },
      {
        name: "description",
        content:
          "Faça uma prova objetiva com tempo contado e veja sua nota e seus erros por matéria.",
      },
      { property: "og:title", content: "Simulado cronometrado com IA — Estudaí" },
      {
        property: "og:description",
        content: "Prova objetiva com tempo contado, nota e erros por matéria.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SimuladoPage,
});

function SimuladoPage() {
  const { exam, subject } = useExamMode();
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<Level>("adulto");
  const [count, setCount] = useState(10);
  const [sim, setSim] = useState<Simulado | null>(null);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [left, setLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const recorded = useRef(false);

  const score = sim
    ? sim.questions.reduce((n, q, i) => n + (picked[i] === q.answer ? 1 : 0), 0)
    : 0;

  function stop() {
    if (recorded.current || !sim) return;
    recorded.current = true;
    const used = Math.max(0, simuladoSeconds(sim.questions.length) - left);
    setRunning(false);
    setDone(true);
    void recordActivity({
      kind: "simulado",
      exam,
      subject,
      topic: sim.title,
      correct: score,
      total: sim.questions.length,
      seconds: used,
    });
    void saveErrors(
      exam,
      sim.questions
        .map((q, i) => ({ q, i }))
        .filter(({ q, i }) => picked[i] !== q.answer)
        .map(({ q, i }) => ({
          question: q,
          subject: q.subject,
          wrongAnswer: picked[i] === undefined ? "em branco" : q.options[picked[i]],
        })),
    );
  }

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running && left === 0) stop();
  });

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProgress(0);
    setError("");
    setSim(null);
    setPicked({});
    setDone(false);
    setRunning(false);
    recorded.current = false;
    const examName = getExam(exam)?.name;
    const finalTopic =
      topic.trim() ||
      (examName ? `${examName} — ${subject || "todas as matérias do edital"}` : "Prova objetiva");
    try {
      const fresh = simuladoSchema.parse(
        await generateStudy(
          { kind: "simulado", topic: finalTopic, level, count, extra: "", exam, subject },
          setProgress,
        ),
      );
      setSim(fresh);
      setLeft(simuladoSeconds(fresh.questions.length));
      setRunning(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro");
    } finally {
      setBusy(false);
    }
  }

  const bySubject = new Map<string, { correct: number; total: number }>();
  if (sim && done) {
    sim.questions.forEach((q, i) => {
      const row = bySubject.get(q.subject) ?? { correct: 0, total: 0 };
      row.total += 1;
      if (picked[i] === q.answer) row.correct += 1;
      bySubject.set(q.subject, row);
    });
  }

  return (
    <ToolShell
      title="Simulado cronometrado"
      subtitle="Prova objetiva com tempo contado, como no dia do exame."
    >
      <ExamModePicker />
      <form onSubmit={start} className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          aria-label="Tema do simulado"
          minLength={2}
          maxLength={300}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Ex.: PRF — Legislação de Trânsito"
          className={`${inputCls} sm:col-span-2`}
        />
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
          aria-label="Quantidade de questões"
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
          className={inputCls}
        >
          {[5, 10, 15].map((n) => (
            <option key={n} value={n}>
              {n} questões · {Math.round((n * 90) / 60)} min
            </option>
          ))}
        </select>
        <Button type="submit" disabled={busy} className="sm:col-span-2">
          {busy ? "Preparando a prova…" : "Iniciar simulado"}
        </Button>
      </form>
      {busy && (
        <p role="status" className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 motion-safe:animate-spin" />
          {progress > 0 ? "Montando a prova…" : "Pensando no seu tema…"}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}

      {sim && (
        <div className="mt-8 space-y-6">
          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
            <div>
              <p className="font-display text-lg font-bold">{sim.title}</p>
              <p className="text-xs text-muted-foreground">
                {done ? "Prova encerrada" : "Tempo restante"} ·{" "}
                {Object.keys(picked).length} de {sim.questions.length} respondidas
              </p>
            </div>
            <p
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-2 font-display text-xl font-bold tabular-nums",
                !done && left < 60 ? "bg-destructive/15 text-destructive" : "bg-primary/15",
              )}
            >
              <Timer className="size-4" />
              {formatDuration(left)}
            </p>
            {!done && (
              <Button onClick={stop} variant="outline">
                Entregar agora
              </Button>
            )}
          </div>

          {done && (
            <div className="rounded-lg bg-primary/15 p-6 text-center">
              <p className="font-display text-2xl font-bold">
                {score} de {sim.questions.length} ({Math.round((score / sim.questions.length) * 100)}
                %)
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Você usou {formatDuration(simuladoSeconds(sim.questions.length) - left)}.
              </p>
              {bySubject.size > 0 && (
                <ul className="mx-auto mt-4 grid max-w-md gap-2 text-left text-sm">
                  {[...bySubject.entries()].map(([name, row]) => (
                    <li key={name} className="flex items-center gap-3">
                      <span className="min-w-0 flex-1 truncate">{name}</span>
                      <span
                        className="h-2 w-24 overflow-hidden rounded-full bg-secondary"
                        aria-hidden
                      >
                        <span
                          className="block h-full bg-primary"
                          style={{ width: `${(row.correct / row.total) * 100}%` }}
                        />
                      </span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {row.correct}/{row.total}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {sim.questions.map((q, i) => {
            const p = picked[i];
            return (
              <div key={i} className="rounded-lg border border-border bg-card/70 p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-primary">
                  {q.subject}
                </p>
                <p className="mt-1 font-medium">
                  {i + 1}. {q.question}
                </p>
                <div className="mt-3 grid gap-2">
                  {q.options.map((o, j) => (
                    <Button
                      variant="outline"
                      key={j}
                      type="button"
                      disabled={done}
                      onClick={() => setPicked((prev) => ({ ...prev, [i]: j }))}
                      className={cn(
                        "h-auto min-h-11 justify-start whitespace-normal rounded-md border px-3 py-2 text-left text-sm disabled:opacity-100",
                        done && j === q.answer
                          ? "border-success bg-success/15"
                          : done && j === p
                            ? "border-destructive bg-destructive/15"
                            : p === j
                              ? "border-primary bg-primary/10"
                              : "border-border hover:border-primary/50",
                      )}
                    >
                      {o}
                    </Button>
                  ))}
                </div>
                {done && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    {p === q.answer ? "✅ Você acertou. " : "❌ "}
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </ToolShell>
  );
}
