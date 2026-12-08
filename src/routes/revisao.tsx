import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { LoaderCircle, RotateCcw } from "lucide-react";
import { SignInCard, ToolShell } from "@/components/StudyNav";
import { useStudent } from "@/lib/auth-context";
import { loadDueReviews, saveReview, type StoredReview } from "@/lib/study-store";
import { REVIEW_INTERVALS } from "@/lib/study";

export const Route = createFileRoute("/revisao")({
  head: () => ({
    meta: [
      { title: "Revisão espaçada de flashcards — Estudaí" },
      {
        name: "description",
        content:
          "Os cartões que você erra voltam em dias certos, para você memorizar de verdade.",
      },
      { property: "og:title", content: "Revisão espaçada de flashcards — Estudaí" },
      {
        property: "og:description",
        content: "Os cartões que você erra voltam em dias certos para você não esquecer.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Revisao,
});

function Revisao() {
  const { user } = useStudent();
  const [due, setDue] = useState<StoredReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ok, setOk] = useState(0);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    void loadDueReviews().then((rows) => {
      setDue(rows);
      setLoading(false);
    });
  }, [user]);

  async function answer(gotIt: boolean) {
    const review = due[idx];
    if (!review) return;
    setFlipped(false);
    setIdx((i) => i + 1);
    if (gotIt) setOk((n) => n + 1);
    await saveReview(review.card, review.exam, review.subject, gotIt, review.box);
  }

  const review = due[idx];

  return (
    <ToolShell
      title="Revisão do dia"
      subtitle="Só os cartões que venceram. Cada acerto adia a próxima visita."
    >
      {!user ? (
        <SignInCard message="Crie sua conta grátis para guardar seus cartões e revisá-los em dias certos." />
      ) : loading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 motion-safe:animate-spin" /> Procurando cartões vencidos…
        </p>
      ) : due.length === 0 ? (
        <div className="rounded-lg border border-border bg-card/70 p-6 text-center">
          <p className="font-display text-xl font-bold">Nada para revisar hoje.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Crie flashcards e marque o que você ainda não sabe — eles voltam aqui na hora certa.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <a href="/flashcards">Criar flashcards</a>
          </Button>
        </div>
      ) : review ? (
        <div className="mt-8">
          <p className="mb-3 text-sm text-muted-foreground">
            {due.length} cartões vencidos · {idx + 1} de {due.length}
          </p>
          <Button
            variant="outline"
            type="button"
            onClick={() => setFlipped(!flipped)}
            aria-label="Virar cartão"
            className="flex h-72 w-full flex-col items-center justify-center whitespace-normal rounded-lg border border-border bg-card p-8 text-center"
          >
            <span className={flipped ? "text-lg" : "font-display text-2xl font-bold"}>
              {flipped ? review.card.back : review.card.front}
            </span>
            <span className="mt-4 block text-xs text-muted-foreground">
              {review.subject || "Sem matéria"} · caixa {review.box} de {REVIEW_INTERVALS.length}
            </span>
          </Button>
          {flipped && (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button variant="outline" onClick={() => answer(false)} className="h-11">
                Errei
              </Button>
              <Button onClick={() => answer(true)} className="h-11">
                Acertei
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-8 rounded-lg bg-primary/15 p-6 text-center">
          <p className="font-display text-xl font-bold">
            Revisão concluída: {ok} de {due.length} acertos.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Os que você errou voltam amanhã; os que você acertou demoram mais para aparecer.
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => {
              setIdx(0);
              setOk(0);
              void loadDueReviews().then(setDue);
            }}
          >
            <RotateCcw className="size-4" /> Ver a fila de novo
          </Button>
        </div>
      )}
    </ToolShell>
  );
}
