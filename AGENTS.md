<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- AI chat streams plain text from the server route src/routes/api/chat.ts via @lovable.dev/ai-gateway (Responses for OpenAI, Messages for Anthropic, Chat Completions for Google, per src/lib/models.ts api field); why: SDK calls must stay server-side.
- Study teacher definitions live in src/lib/agents.ts; the general teacher routes with strict json_schema classification; why: one source for subject identities and teaching prompts.
- App is dark-only (tokens in :root); why: chosen visual direction.
- Chat model picker lists only models from src/lib/models.ts that the AI Gateway serves; why: never show users an AI that isn't really answering.
- Study tools have separate /quiz, /flashcards and /plano pages with shared navigation; why: each learning workflow is directly accessible.
- Study material streams JSON through /api/study and is validated using src/lib/study.ts before rendering; why: avoid buffered generation timeouts and invalid quizzes or cards.

- Student chat uses AI Elements with UIMessage parts on /professor, backed by one private study_conversations row per user; why: preserve a single conversation across devices.
- Trial eligibility is derived from the verified signup timestamp; the claim_study_activity RPC atomically enforces daily usage and expiry before every AI operation; why: students cannot extend or bypass the trial.
- Managed auth gates /professor, while both AI HTTP handlers validate their own bearer token; why: page guards alone do not protect inference or private data.
- Study plans persist in one study_plans row per user (plan jsonb + done task keys), written from the browser under owner-only RLS; why: progress survives reloads and devices.
