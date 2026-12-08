import { z } from "zod";

export const studyKinds = ["quiz", "flashcards", "plan", "true_false", "simulado"] as const;

export const studyRequestSchema = z.object({
  kind: z.enum(studyKinds),
  topic: z.string().trim().min(2).max(300),
  level: z.enum(["fundamental", "medio", "adulto"]).default("medio"),
  count: z.number().int().min(3).max(20).default(8),
  extra: z.string().trim().max(500).default(""),
  exam: z.string().trim().max(40).default(""),
  subject: z.string().trim().max(120).default(""),
});

const questionSchema = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  answer: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
});
export const quizSchema = z.object({ questions: z.array(questionSchema).min(1) });

// Cebraspe/CESPE style: one statement, right or wrong.
const tfQuestionSchema = z.object({
  statement: z.string().min(1),
  answer: z.boolean(),
  explanation: z.string().min(1),
});
export const tfQuizSchema = z.object({ questions: z.array(tfQuestionSchema).min(1) });

// Timed mock exam: every question carries the subject it belongs to.
const simuladoQuestionSchema = z.object({
  subject: z.string().min(1),
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  answer: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
});
export const simuladoSchema = z.object({
  title: z.string().min(1),
  questions: z.array(simuladoQuestionSchema).min(1),
});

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
export type TrueFalseQuestion = z.infer<typeof tfQuestionSchema>;
export type SimuladoQuestion = z.infer<typeof simuladoQuestionSchema>;
export type Simulado = z.infer<typeof simuladoSchema>;
export type StudyCard = z.infer<typeof cardsSchema>["cards"][number];
export type StudyPlan = z.infer<typeof planSchema>;

export function quizScore(questions: Question[], answers: Record<number, number>) {
  return questions.reduce(
    (score, question, index) => score + (answers[index] === question.answer ? 1 : 0),
    0,
  );
}

export function tfScore(questions: TrueFalseQuestion[], answers: Record<number, boolean>) {
  return questions.reduce(
    (score, question, index) => score + (answers[index] === question.answer ? 1 : 0),
    0,
  );
}

// A mock exam gives 90 seconds per question.
export const SIMULADO_SECONDS_PER_QUESTION = 90;
export const simuladoSeconds = (count: number) => count * SIMULADO_SECONDS_PER_QUESTION;

export function formatDuration(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}h ${pad(m)}min` : `${m}min ${pad(sec)}s`;
}

// Leitner boxes for spaced revision: the card comes back later every time you get it right.
export const REVIEW_INTERVALS = [1, 3, 7, 16, 35] as const;
export const MAX_REVIEW_BOX = REVIEW_INTERVALS.length;
export const MAX_REVIEW_BOXES = MAX_REVIEW_BOX;

export function nextReviewBox(box: number, gotIt: boolean) {
  if (!gotIt) return 1;
  return Math.min(box + 1, MAX_REVIEW_BOX);
}

export function nextReviewDate(box: number, from = new Date()) {
  const days = REVIEW_INTERVALS[Math.min(box, MAX_REVIEW_BOX) - 1] ?? REVIEW_INTERVALS[0];
  return new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
}

// Stable id for a card so the same front keeps its memory box across sessions.
export function cardId(front: string) {
  let hash = 5381;
  const text = front.trim().toLowerCase();
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  return `${Math.abs(hash).toString(36)}-${text.length.toString(36)}`;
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
