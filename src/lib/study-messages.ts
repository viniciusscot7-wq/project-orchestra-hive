import { z } from "zod";
import type { UIMessage } from "ai";
export const savedMessageSchema = z
  .object({
    id: z.string().min(1),
    role: z.enum(["user", "assistant"]),
    parts: z.array(z.object({ type: z.literal("text"), text: z.string() })),
    metadata: z.object({ agent: z.string(), model: z.string() }).optional(),
  })
  .transform(({ metadata, ...message }) => ({ ...message, ...(metadata ? { metadata } : {}) }));
export const savedMessagesSchema = z.array(savedMessageSchema);
export type StudyMessage = UIMessage<{ agent: string; model: string }>;
export function textOf(message: StudyMessage) {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
}
