import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { LoaderCircle } from "lucide-react";
import { ToolShell, LEVELS, inputCls, type Level } from "@/components/StudyNav";
import { ExamModePicker, useExamMode } from "@/components/ExamMode";
import { getExam } from "@/lib/exams";
import {
  generateStudy,
  quizSchema,
  quizScore,
  tfQuizSchema,
  tfScore,
  type Question,
  type TrueFalseQuestion,
} from "@/lib/study";
import { recordActivity, saveErrors } from "@/lib/study-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/quiz")({
  head: () => ({
    meta: [
      { title: "Quizzes e simulados com IA — Estudaí" },
      {
        name: "description",
        content: "Gere quizzes de múltipla escolha ou Certo/Errado e veja a explicação de cada resposta.",
      },
      { property: "og:title", content: "Quizzes e simulados com IA — Estudaí" },
      {
        property: "og:description",
        content: "Gere quizzes de múltipla escolha ou Certo/Errado e veja a explicação de cada resposta.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Quiz,
});

type Style = "mc" | "tf";

function Quiz() {
  const { exam, subject } = useExamMode();
  const [style, setStyle] = useState<Style>("mc");
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<Level>("medio");
  const [count, setCount] = useState(5);
  const [qs, setQs] = useState<Question[]>([]);
  const [tf, setTf] = useState<TrueFalseQuestion[]>([]);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [tfPicked, setTfPicked] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const recorded = useRef(false);
  const usedTopic = useRef("");

  const fallbackTopic = () => {
    const name = getExam(exam)?.name;
    return name ? `${name} — ${subject || "matérias do edital"}` : "";
  };

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const finalTopic = topic.trim() || fallbackTopic();
    if (finalTopic.length < 2) return setError("Escreva um tema ou escolha um concurso.");
    setBusy(true);
    setProgress(0);
    setError("");
    setQs([]);
    setTf([]);
    setPicked({});
    setTfPicked({});
    recorded.current = false;
    usedTopic.current = finalTopic;
    const req = { topic: finalTopic, level, count, extra: "", exam, subject };
    try {
      if (style === "tf")
        setTf(tfQuizSchema.parse(await generateStudy({ kind: "true_false", ...req }, setProgress)).questions);
      else setQs(quizSchema.parse(await generateStudy({ kind: "quiz", ...req }, setProgress)).questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro");
    } finally {
      setBusy(false);
    }
  }

  const total = qs.length || tf.length;
  const answered = qs.length ? Object.keys(picked).length : Object.keys(tfPicked).length;
  const score = qs.length ? quizScore(qs, picked) : tfScore(tf, tfPicked);
  const finished = total > 0 && answered === total;

  useEffect(() => {
    if (!finished || recorded.current) return;
    recorded.current = true;
    void recordActivity({
      kind: qs.length ? "quiz" : "true_false",
      exam,
      subject,
      topic: usedTopic.current,
      correct: score,
      total,
    });
    const wrong = qs.length
      ? qs.flatMap((q, i) =>
          picked[i] === q.answer ? [] : [{ question: q, subject, wrongAnswer: q.options[picked[i] ?? 0] }],
        )
      : tf.flatMap((q, i) =>
          tfPicked[i] === q.answer
            ? []
            : [{ question: q, subject, wrongAnswer: tfPicked[i] ? "Certo" : "Errado" }],
        );
    void saveErrors(exam, wrong);
  });

  return (
    <ToolShell title="Quizzes" subtitle="Um desafio novo a cada assunto.">
      <ExamModePicker />
      <div className="mt-4 inline-flex rounded-md border border-border p-1" role="group" aria-label="Estilo">
        {(
          [
            ["mc", "Múltipla escolha"],
            ["tf", "Certo ou Errado"],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={style === id ? "default" : "ghost"}
            aria-pressed={style === id}
            onClick={() => setStyle(id)}
          >
            {label}
          </Button>
        ))}
      </div>
      <form onSubmit={start} className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          aria-label="Tema do quiz"
          maxLength={300}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder={
            exam ? "Opcional: um assunto específico do edital" : "Ex.: Revolução Francesa, equações do 2º grau"
          }
          className={`${inputCls} sm:col-span-2`}
        />
        <select aria-label="Nível" value={level} onChange={(e) => setLevel(e.target.value as Level)} className={inputCls}>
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
        </div>
      )}
      {tf.length > 0 && (
        <div className="mt-8 space-y-6">
          {tf.map((q, i) => {
            const p = tfPicked[i];
            return (
              <div key={i} className="rounded-lg border border-border bg-card/70 p-5">
                <p className="font-medium">
                  {i + 1}. {q.statement}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {[true, false].map((v) => (
                    <Button
                      key={String(v)}
                      variant="outline"
                      disabled={p !== undefined}
                      onClick={() => setTfPicked((prev) => ({ ...prev, [i]: v }))}
                      className={cn(
                        "h-11 disabled:opacity-100",
                        p !== undefined && v === q.answer && "border-success bg-success/15",
                        p !== undefined && v === p && p !== q.answer && "border-destructive bg-destructive/15",
                      )}
                    >
                      {v ? "Certo" : "Errado"}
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
        </div>
      )}
      {finished && (
        <p className="mt-6 rounded-lg bg-primary/15 p-4 text-center font-display text-xl font-bold">
          Você acertou {score} de {total}!
          {score < total && (
            <span className="mt-1 block text-sm font-normal text-muted-foreground">
              Os erros foram para o seu caderno de erros.
            </span>
          )}
        </p>
      )}
    </ToolShell>
  );
}
