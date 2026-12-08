// Browser-side helpers for the study data that lives in the student's account:
// exam preference, activity history, error notebook and spaced revision.
import { supabase } from "@/integrations/supabase/client";
import { cardId, nextReviewBox, nextReviewDate, type StudyCard } from "@/lib/study";

export interface ActivityInput {
  kind: string;
  exam?: string;
  subject?: string;
  topic?: string;
  correct: number;
  total: number;
  seconds?: number;
}

export async function recordActivity(input: ActivityInput) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("study_records").insert({
    user_id: user.id,
    kind: input.kind,
    exam: input.exam ?? "",
    subject: input.subject ?? "",
    topic: input.topic ?? "",
    correct: input.correct,
    total: input.total,
    seconds: input.seconds ?? 0,
  });
}

export interface ErrorInput {
  question: unknown;
  subject?: string;
  wrongAnswer?: string;
}

export async function saveErrors(exam: string, items: ErrorInput[]) {
  if (!items.length) return;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("study_errors").insert(
    items.map((item) => ({
      user_id: user.id,
      question: item.question as object,
      exam,
      subject: item.subject ?? "",
      wrong_answer: item.wrongAnswer ?? "",
    })),
  );
}

export interface StoredError {
  id: string;
  question: unknown;
  exam: string;
  subject: string;
  wrong_answer: string;
  seen_at: string;
  solved: boolean;
}

export async function loadErrors(): Promise<StoredError[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("study_errors")
    .select("id,question,exam,subject,wrong_answer,seen_at,solved")
    .eq("user_id", user.id)
    .eq("solved", false)
    .order("seen_at", { ascending: false })
    .limit(200);
  return (data ?? []) as StoredError[];
}

export async function resolveError(id: string) {
  await supabase.from("study_errors").update({ solved: true }).eq("id", id);
}

export async function forgetError(id: string) {
  await supabase.from("study_errors").delete().eq("id", id);
}

export interface Profile {
  exam: string;
  subject: string;
}

export async function loadProfile(): Promise<Profile> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { exam: "", subject: "" };
  const { data } = await supabase
    .from("study_profiles")
    .select("exam,subject")
    .eq("user_id", user.id)
    .maybeSingle();
  return { exam: data?.exam ?? "", subject: data?.subject ?? "" };
}

export async function saveProfile(profile: Profile) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("study_profiles").upsert({
    user_id: user.id,
    exam: profile.exam,
    subject: profile.subject,
    updated_at: new Date().toISOString(),
  });
}

export async function saveReview(
  card: StudyCard,
  exam: string,
  subject: string,
  gotIt: boolean,
  box = 1,
) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const nextBox = nextReviewBox(box, gotIt);
  await supabase.from("study_reviews").upsert({
    user_id: user.id,
    card_id: cardId(card.front),
    card: card as object,
    exam,
    subject,
    box: nextBox,
    due_at: nextReviewDate(nextBox).toISOString(),
    updated_at: new Date().toISOString(),
  });
}

export interface StoredReview {
  card_id: string;
  card: StudyCard;
  exam: string;
  subject: string;
  box: number;
  due_at: string;
}

export async function loadDueReviews(): Promise<StoredReview[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("study_reviews")
    .select("card_id,card,exam,subject,box,due_at")
    .eq("user_id", user.id)
    .lte("due_at", new Date().toISOString())
    .order("due_at", { ascending: true })
    .limit(50);
  return (data ?? []) as StoredReview[];
}

export async function countDueReviews() {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return 0;
  const { count } = await supabase
    .from("study_reviews")
    .select("card_id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .lte("due_at", new Date().toISOString());
  return count ?? 0;
}

export interface StoredRecord {
  kind: string;
  exam: string;
  subject: string;
  topic: string;
  correct: number;
  total: number;
  seconds: number;
  created_at: string;
}

export async function loadRecords(): Promise<StoredRecord[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("study_records")
    .select("kind,exam,subject,topic,correct,total,seconds,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(500);
  return (data ?? []) as StoredRecord[];
}
