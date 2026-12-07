import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { savedMessagesSchema } from "./study-messages";
import { trialStatus, DAILY_ACTIVITIES } from "./trial";

export const getConversation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("study_conversations")
      .select("messages,version")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error("Não foi possível carregar sua conversa.");
    return {
      messages: savedMessagesSchema.parse(data?.messages ?? []),
      version: data?.version ?? 0,
    };
  });
export const getStudyAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.auth.getUser();
    if (error || !data.user) throw new Error("Entre novamente na sua conta.");
    const now = new Date();
    const { data: usage, error: usageError } = await context.supabase
      .from("study_daily_usage")
      .select("activities")
      .eq("user_id", context.userId)
      .eq("usage_day", now.toISOString().slice(0, 10))
      .maybeSingle();
    if (usageError) throw new Error("Não foi possível carregar seu uso.");
    return {
      ...trialStatus(data.user.created_at, now),
      remaining: Math.max(0, DAILY_ACTIVITIES - (usage?.activities ?? 0)),
    };
  });
