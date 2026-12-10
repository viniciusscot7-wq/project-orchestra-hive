import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SignInCard, ToolShell } from "@/components/StudyNav";
import { useStudent } from "@/lib/auth-context";
import { forgetError, loadErrors, resolveError, type StoredError } from "@/lib/study-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/erros")({
  head: () => ({
    meta: [
      { title: "Caderno de erros — Estudaí" },
      { name: "description", content: "Refaça as questões que você errou até acertar." },
      { property: "og:title", content: "Caderno de erros — Estudaí" },
      { property: "og:description", content: "Refaça as questões que você errou até acertar." },
    ],
  }),
  component: Erros,
});

type MC = { question: string; options: string[]; answer: number; explanation: string; subject?: string };
type TF = { statement: string; answer: boolean; explanation: string };

function Erros() {
  const { user } = useStudent();
  const [items, setItems] = useState<StoredError[]>([]);
  const [loading, setLoading] = useState(true);
  const [picked, setPicked] = useState<Record<string, number | boolean>>({});

  useEffect(() => {
    if (!user) return setLoading(false);
    void loadErrors().then((rows) => {
      setItems(rows);
      setLoading(false);
    });
  }, [user]);

  function remove(id: string, solved: boolean) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    void (solved ? resolveError(id) : forgetError(id));
  }

  return (
    <ToolShell title="Caderno de erros" subtitle="Toda questão errada vira uma chance de acertar.">
      {!user ? (
        <SignInCard message="Entre na sua conta para guardar as questões que você errar." />
      ) : loading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 motion-safe:animate-spin" /> Carregando…
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-border bg-card/70 p-6 text-center text-sm text-muted-foreground">
          Nenhum erro guardado. As questões que você errar nos quizzes e simulados aparecem aqui.
        </p>
      ) : (
        <div className="space-y-6">
          <p className="text-sm text-muted-foreground">{items.length} questões para refazer</p>
          {items.map((item) => {
            const q = item.question as MC & TF;
            const isTF = typeof q.statement === "string";
            const p = picked[item.id];
            const right = p !== undefined && p === q.answer;
            const choices: { label: string; value: number | boolean }[] = isTF
              ? [
                  { label: "Certo", value: true },
                  { label: "Errado", value: false },
                ]
              : (q.options ?? []).map((o, j) => ({ label: o, value: j }));
            return (
              <div key={item.id} className="rounded-lg border border-border bg-card/70 p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-primary">
                    {item.subject || "Sem matéria"}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Apagar do caderno"
                    onClick={() => remove(item.id, false)}
                  >
                    <Trash2 />
                  </Button>
                </div>
                <p className="font-medium">{isTF ? q.statement : q.question}</p>
                <div className="mt-3 grid gap-2">
                  {choices.map((c) => (
                    <Button
                      key={String(c.value)}
                      variant="outline"
                      disabled={p !== undefined}
                      onClick={() => setPicked((prev) => ({ ...prev, [item.id]: c.value }))}
                      className={cn(
                        "h-auto min-h-11 justify-start whitespace-normal text-left disabled:opacity-100",
                        p !== undefined && c.value === q.answer && "border-success bg-success/15",
                        p !== undefined && c.value === p && p !== q.answer && "border-destructive bg-destructive/15",
                      )}
                    >
                      {c.label}
                    </Button>
                  ))}
                </div>
                {p !== undefined && (
                  <div className="mt-3 space-y-3 text-sm text-muted-foreground">
                    <p>
                      {right ? "✅ Agora foi! " : "❌ Ainda não. "}
                      {q.explanation}
                    </p>
                    <div className="flex gap-2">
                      {right && <Button onClick={() => remove(item.id, true)}>Marcar como aprendida</Button>}
                      <Button
                        variant="outline"
                        onClick={() =>
                          setPicked((prev) => {
                            const next = { ...prev };
                            delete next[item.id];
                            return next;
                          })
                        }
                      >
                        Tentar de novo
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </ToolShell>
  );
}
