import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export async function authenticateStudent(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Service configuration missing");
  const client = createClient<Database>(url, key, {
    global: {
      headers: { Authorization: authorization },
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (headers.get("Authorization") === `Bearer ${key}` && key.startsWith("sb_"))
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(authorization.slice(7));
  if (error || !data.user) return null;
  return { client, user: data.user };
}

export async function claimActivity(
  client: NonNullable<Awaited<ReturnType<typeof authenticateStudent>>>["client"],
) {
  const { error } = await client.rpc("claim_study_activity");
  if (!error) return null;
  if (error.message.includes("TRIAL_EXPIRED"))
    return new Response(
      "Seus 30 dias grátis terminaram. Seu histórico continua disponível; nenhum valor será cobrado automaticamente.",
      { status: 403 },
    );
  if (error.message.includes("DAILY_LIMIT"))
    return new Response(
      "Você usou as 10 atividades de hoje. O limite renova à meia-noite UTC (21h de Brasília).",
      { status: 429 },
    );
  throw new Error("Could not record study usage");
}
