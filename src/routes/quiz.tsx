import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { LoaderCircle } from "lucide-react";
import { ToolShell, LEVELS, inputCls, type Level } from "@/components/StudyNav";
import { generateStudy, quizSchema, quizScore, type Question } from "@/lib/study";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/quiz")({
  head: () => ({
    meta: [
      { title: "Quizzes e simulados com IA — Estudaí" },
      {
        name: "description",
        content: "Gere quizzes sobre qualquer tema e veja a explicação de cada resposta.",
      },
      { property: "og:title", content: "Quizzes e simulados com IA — Estudaí" },
      {
        property: "og:description",
        content: "Gere quizzes sobre qualquer tema e veja a explicação de cada resposta.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Quiz,
});

function Quiz() {
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<Level>("medio");
  const [count, setCount] = useState(5);
  const [qs, setQs] = useState<Question[]>([]);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProgress(0);
    setError("");
    setQs([]);
    setPicked({});
    try {
      setQs(
        quizSchema.parse(
          await generateStudy({ kind: "quiz", topic, level, count, extra: "" }, setProgress),
        ).questions,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro");
    } finally {
      setBusy(false);
    }
  }

  const answered = Object.keys(picked).length;
  const score = quizScore(qs, picked);

  return (
    <ToolShell title="Quizzes e simulados" subtitle="Um desafio novo a cada assunto.">
      <form onSubmit={start} className="grid gap-3 sm:grid-cols-2">
        <input
          aria-label="Tema do quiz"
          required
          minLength={2}
          maxLength={300}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Ex.: Revolução Francesa, equações do 2º grau"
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
          aria-label="Quantidade"
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
          className={inputCls}
        >
          {[5, 10, 15].map((n) => (
            <option key={n} value={n}>
              {n} questões
            </option>
          ))}
        </select>
        <Button type="submit" disabled={busy}>
          {busy ? "Gerando…" : "Gerar quiz"}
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
      {qs.length > 0 && (
        <div className="mt-8 space-y-6">
          {qs.map((q, i) => {
            const p = picked[i];
            return (
              <div key={i} className="rounded-lg border border-border bg-card/70 p-5">
                <p className="font-medium">
                  {i + 1}. {q.question}
                </p>
                <div className="mt-3 grid gap-2">
                  {q.options.map((o, j) => (
                    <Button
                      variant="outline"
                      key={j}
                      type="button"
                      disabled={p !== undefined}
                      onClick={() => setPicked((prev) => ({ ...prev, [i]: j }))}
                      className={cn(
                        "h-auto min-h-11 justify-start whitespace-normal rounded-md border px-3 py-2 text-left text-sm disabled:opacity-100",
                        p === undefined
                          ? "border-border hover:border-primary/50"
                          : j === q.answer
                            ? "border-success bg-success/15"
                            : j === p
                              ? "border-destructive bg-destructive/15"
                              : "border-border opacity-60",
                      )}
                    >
                      {o}
                    </Button>
                  ))}
                </div>
                {p !== undefined && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    {p === q.answer ? "✅ Correto! " : "❌ Não foi dessa vez. "}
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
          {answered === qs.length && (
            <p className="rounded-lg bg-primary/15 p-4 text-center font-display text-xl font-bold">
              Você acertou {score} de {qs.length}!
            </p>
          )}
        </div>
      )}
    </ToolShell>
  );
}
