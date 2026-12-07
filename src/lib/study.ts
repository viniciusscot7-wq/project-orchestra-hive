import { z } from "zod";

export const studyRequestSchema = z.object({
  kind: z.enum(["quiz", "flashcards", "plan"]),
  topic: z.string().trim().min(2).max(300),
  level: z.enum(["fundamental", "medio", "adulto"]).default("medio"),
  count: z.number().int().min(3).max(20).default(8),
  extra: z.string().trim().max(500).default(""),
});

const questionSchema = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  answer: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
});
export const quizSchema = z.object({ questions: z.array(questionSchema).min(1) });
export const cardsSchema = z.object({
  cards: z.array(z.object({ front: z.string().min(1), back: z.string().min(1) })).min(1),
});
export const planSchema = z.object({
  title: z.string().min(1),
  weeks: z
    .array(
      z.object({
        week: z.number().int().positive(),
        focus: z.string().min(1),
        tasks: z.array(z.string().min(1)).min(1),
      }),
    )
    .min(1),
});
export type StudyRequest = z.infer<typeof studyRequestSchema>;
export type Question = z.infer<typeof questionSchema>;
export type StudyCard = z.infer<typeof cardsSchema>["cards"][number];
export type StudyPlan = z.infer<typeof planSchema>;

export function quizScore(questions: Question[], answers: Record<number, number>) {
  return questions.reduce(
    (score, question, index) => score + (answers[index] === question.answer ? 1 : 0),
    0,
  );
}

export async function generateStudy(body: StudyRequest, onProgress: (characters: number) => void) {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Entre na sua conta para gerar materiais de estudo.");
  const res = await fetch("/api/study", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session.access_token}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.text()) || "Não foi possível gerar o material.");
  if (!res.body) throw new Error("A resposta chegou vazia. Tente novamente.");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    text += decoder.decode(chunk.value, { stream: true });
    onProgress(text.length);
  }
  text += decoder.decode();
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error("O material não foi concluído. Tente gerar novamente.");
  }
}
