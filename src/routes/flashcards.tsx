import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { LoaderCircle } from "lucide-react";
import { generateStudy, cardsSchema, type StudyCard } from "@/lib/study";
import { ToolShell, LEVELS, inputCls, type Level } from "@/components/StudyNav";
import { ExamModePicker, useExamMode } from "@/components/ExamMode";
import { recordActivity, saveReview } from "@/lib/study-store";

export const Route = createFileRoute("/flashcards")({
  head: () => ({
    meta: [
      { title: "Flashcards com IA — Estudaí" },
      {
        name: "description",
        content: "Crie cartões de revisão sobre qualquer assunto e memorize mais rápido.",
      },
      { property: "og:title", content: "Flashcards com IA — Estudaí" },
      {
        property: "og:description",
        content: "Crie cartões de revisão sobre qualquer assunto e memorize mais rápido.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Flashcards,
});

function Flashcards() {
  const { exam, subject } = useExamMode();
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<Level>("medio");
  const [cards, setCards] = useState<StudyCard[]>([]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProgress(0);
    setError("");
    setCards([]);
    setIdx(0);
    setFlipped(false);
    setKnown(0);
    try {
      setCards(
        cardsSchema.parse(
          await generateStudy(
            { kind: "flashcards", topic, level, count: 10, extra: "", exam, subject },
            setProgress,
          ),
        ).cards,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro");
    } finally {
      setBusy(false);
    }
  }

  function next(gotIt: boolean) {
    if (gotIt) setKnown((k) => k + 1);
    const current = cards[idx];
    if (current) void saveReview(current, exam, subject, gotIt);
    if (idx === cards.length - 1)
      void recordActivity({
        kind: "flashcards",
        exam,
        subject,
        topic,
        correct: known + (gotIt ? 1 : 0),
        total: cards.length,
      });
    setFlipped(false);
    setIdx((i) => i + 1);
  }

  const card = cards[idx];

  return (
    <ToolShell title="Flashcards" subtitle="As pequenas revisões que fazem a diferença.">
      <ExamModePicker />
      <p className="mt-3 text-xs text-muted-foreground">
        Os cartões que você marcar voltam na Revisão do dia, em intervalos cada vez maiores.
      </p>
      <form onSubmit={start} className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          aria-label="Assunto dos flashcards"
          required
          minLength={2}
          maxLength={300}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Ex.: verbos irregulares em inglês"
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
        <Button type="submit" disabled={busy}>
          {busy ? "Gerando…" : "Criar cartões"}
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
      {card && (
        <div className="mt-8">
          <p className="mb-3 text-sm text-muted-foreground">
            Cartão {idx + 1} de {cards.length}
          </p>
          <Button
            variant="outline"
            type="button"
            onClick={() => setFlipped(!flipped)}
            aria-label="Virar cartão"
            className="flex h-72 w-full flex-col items-center justify-center whitespace-normal rounded-lg border border-border bg-card p-8 text-center"
          >
            <span className={flipped ? "text-lg" : "font-display text-2xl font-bold"}>
              {flipped ? card.back : card.front}
            </span>
            <span className="mt-4 block text-xs text-muted-foreground">
              {flipped ? "Resposta" : "Clique para ver a resposta"}
            </span>
          </Button>
          {flipped && (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={() => next(false)}
                className="h-11 whitespace-normal"
              >
                Ainda não sei
              </Button>
              <Button variant="default" onClick={() => next(true)} className="h-11">
                Já sabia
              </Button>
            </div>
          )}
        </div>
      )}
      {cards.length > 0 && !card && (
        <div className="mt-8 rounded-lg bg-primary/15 p-6 text-center">
          <p className="font-display text-xl font-bold">
            Você já sabia {known} de {cards.length} cartões.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setIdx(0);
              setKnown(0);
            }}
            className="mt-4"
          >
            Revisar de novo
          </Button>
        </div>
      )}
    </ToolShell>
  );
}
