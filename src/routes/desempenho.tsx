import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { SignInCard, ToolShell } from "@/components/StudyNav";
import { useStudent } from "@/lib/auth-context";
import { loadRecords, type StoredRecord } from "@/lib/study-store";
import { bySubject, studyStreak } from "@/lib/stats";
import { formatDuration } from "@/lib/study";

export const Route = createFileRoute("/desempenho")({
  head: () => ({
    meta: [
      { title: "Seu desempenho — Estudaí" },
      { name: "description", content: "Acertos por matéria, tempo estudado e dias seguidos." },
      { property: "og:title", content: "Seu desempenho — Estudaí" },
      { property: "og:description", content: "Acertos por matéria, tempo estudado e dias seguidos." },
    ],
  }),
  component: Desempenho,
});

function Desempenho() {
  const { user } = useStudent();
  const [records, setRecords] = useState<StoredRecord[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!user) return setLoading(false);
    void loadRecords().then((rows) => {
      setRecords(rows);
      setLoading(false);
    });
  }, [user]);

  const correct = records.reduce((n, r) => n + r.correct, 0);
  const total = records.reduce((n, r) => n + r.total, 0);
  const seconds = records.reduce((n, r) => n + r.seconds, 0);
  const subjects = bySubject(records);
  const stats = [
    { label: "Dias seguidos", value: String(studyStreak(records.map((r) => r.created_at))) },
    { label: "Atividades", value: String(records.length) },
    { label: "Acertos", value: total ? `${Math.round((correct / total) * 100)}%` : "—" },
    { label: "Tempo em simulados", value: seconds ? formatDuration(seconds) : "—" },
  ];

  return (
    <ToolShell title="Desempenho" subtitle="Onde você vai bem e o que merece mais atenção.">
      {!user ? (
        <SignInCard message="Entre na sua conta para acompanhar seu desempenho." />
      ) : loading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 motion-safe:animate-spin" /> Carregando…
        </p>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-lg border border-border bg-card/70 p-4">
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="mt-1 font-display text-2xl font-bold">{s.value}</p>
              </div>
            ))}
          </div>
          <div>
            <h2 className="font-display text-xl font-bold">Acertos por matéria</h2>
            {subjects.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Faça quizzes ou simulados para ver seus acertos aqui.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {subjects.map((s) => (
                  <li key={s.subject} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
                    <span className="min-w-0 truncate">{s.subject}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {s.correct}/{s.total} · {Math.round(s.rate * 100)}%
                    </span>
                    <span className="col-span-2 h-2 overflow-hidden rounded-full bg-secondary">
                      <span className="block h-full bg-primary" style={{ width: `${s.rate * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </ToolShell>
  );
}
