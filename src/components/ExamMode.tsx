import { createContext, useContext, useEffect, useState } from "react";
import { useStudent } from "@/lib/auth-context";
import { loadProfile, saveProfile } from "@/lib/study-store";
import { ALL_SUBJECTS, EXAMS, getExam } from "@/lib/exams";
import { inputCls } from "@/lib/study-ui";

interface ExamModeValue {
  exam: string;
  subject: string;
  setExam: (id: string) => void;
  setSubject: (subject: string) => void;
}

const Context = createContext<ExamModeValue>({
  exam: "",
  subject: "",
  setExam: () => {},
  setSubject: () => {},
});

export const useExamMode = () => useContext(Context);

export function ExamModeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useStudent();
  const [exam, setExamState] = useState("");
  const [subject, setSubjectState] = useState("");

  useEffect(() => {
    if (!user) return;
    let alive = true;
    void loadProfile().then((profile) => {
      if (!alive) return;
      setExamState(profile.exam);
      setSubjectState(profile.subject);
    });
    return () => {
      alive = false;
    };
  }, [user]);

  function setExam(id: string) {
    setExamState(id);
    setSubjectState("");
    void saveProfile({ exam: id, subject: "" });
  }

  function setSubject(next: string) {
    setSubjectState(next);
    void saveProfile({ exam, subject: next });
  }

  return (
    <Context.Provider value={{ exam, subject, setExam, setSubject }}>
      {children}
    </Context.Provider>
  );
}

// One bar, used by every study tool: pick a concurso and the whole app follows its edital.
export function ExamModePicker() {
  const { exam, subject, setExam, setSubject } = useExamMode();
  const current = getExam(exam);

  return (
    <div className="rounded-lg border border-border bg-card/60 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Modo de estudo
          <select
            aria-label="Modo de estudo"
            className={inputCls}
            value={exam}
            onChange={(e) => setExam(e.target.value)}
          >
            <option value="">Estudo livre</option>
            {EXAMS.map((e) => (
              <option key={e.id} value={e.id}>
                Concurso {e.name} — {e.org}
              </option>
            ))}
          </select>
        </label>
        {current && (
          <label className="grid gap-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Matéria
            <select
              aria-label="Matéria do edital"
              className={inputCls}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              <option value="">{ALL_SUBJECTS}</option>
              {current.subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {current
          ? `${current.name}: ${current.subjects.length} matérias no edital${subject ? ` · foco em ${subject}` : ""}.`
          : "Escolha um concurso para que quizzes, flashcards e plano sigam as matérias do edital."}
      </p>
    </div>
  );
}
