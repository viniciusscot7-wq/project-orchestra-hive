// Real AI models users can pick in the chat. Only models the AI Gateway actually serves.
// api: which gateway surface streams this model.
export const MODELS = [
  { id: "openai/gpt-6.1-sol", name: "GPT 6.1", by: "OpenAI", api: "responses" },
  { id: "openai/gpt-6.2-sol", name: "GPT 6.2", by: "OpenAI", api: "responses" },
  { id: "openai/gpt-5.5-pro", name: "GPT 5.5 Pro", by: "OpenAI", api: "responses" },
  { id: "anthropic/claude-sonnet-5-5", name: "Claude Sonnet 5.5", by: "Anthropic", api: "messages" },
  { id: "anthropic/claude-opus-5-5", name: "Claude Opus 5.5", by: "Anthropic", api: "messages" },
  { id: "anthropic/claude-fable-5-1", name: "Claude Fable 5.1", by: "Anthropic", api: "messages" },
  { id: "anthropic/claude-haiku-5-5", name: "Claude Haiku 5.5", by: "Anthropic", api: "messages" },
  { id: "google/gemini-3.8-flash", name: "Gemini 3.8 Flash", by: "Google", api: "chat" },
  { id: "google/gemini-3.1-pro-preview", name: "Gemini 3.1 Pro", by: "Google", api: "chat" },
  { id: "openai/gpt-5-mini", name: "GPT 5 Mini", by: "OpenAI", api: "responses" },
  { id: "google/gemini-4-argon", name: "Gemini 4 Argon", by: "Google", api: "chat" },
  { id: "google/gemini-3.1-flash-lite", name: "Gemini 3.1 Flash Lite", by: "Google", api: "chat" },
] as const;
export type ModelId = (typeof MODELS)[number]["id"];
export const DEFAULT_MODEL: ModelId = "openai/gpt-6.1-sol";
export const getModel = (id: string | null | undefined) => MODELS.find((m) => m.id === id) ?? MODELS[0];
