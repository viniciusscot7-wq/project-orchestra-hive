import { createFileRoute } from "@tanstack/react-router";
import {
  GatewayError,
  streamResponse,
  streamChatCompletion,
  streamMessage,
} from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { SPECIALISTS, getAgent } from "@/lib/agents";
import { MODELS, DEFAULT_MODEL, getModel } from "@/lib/models";
import { savedMessagesSchema } from "@/lib/study-messages";

const Body = z.object({
  agent: z.string(),
  model: z
    .string()
    .refine((id) => MODELS.some((model) => model.id === id))
    .default(DEFAULT_MODEL),
  message: z.string().trim().min(1).max(20000),
  messageId: z.string().uuid(),
  version: z.number().int().nonnegative(),
});

async function classify(question: string) {
  const stream = await streamResponse({
    model: "openai/gpt-6.1-sol",
    instructions: "Escolha o professor especialista mais adequado para a dúvida do aluno.",
    input: question,
    text: {
      format: {
        type: "json_schema",
        name: "teacher",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["agent"],
          properties: { agent: { type: "string", enum: SPECIALISTS.map((a) => a.id) } },
        },
      },
    },
  });
  let text = "";
  for await (const event of stream)
    if (event.type === "response.output_text.delta") text += event.delta;
  return z.object({ agent: z.string() }).parse(JSON.parse(text)).agent;
}

async function* answer(
  modelId: string,
  prompt: string,
  messages: { role: "user" | "assistant"; content: string }[],
  signal: AbortSignal,
) {
  const model = getModel(modelId);
  if (model.api === "messages") {
    const stream = await streamMessage(
      { model: model.id, max_tokens: 8000, system: prompt, messages },
      { signal },
    );
    for await (const event of stream) {
      const parsed = z
        .object({
          type: z.literal("content_block_delta"),
          delta: z.object({ type: z.literal("text_delta"), text: z.string() }),
        })
        .safeParse(event);
      if (parsed.success) yield parsed.data.delta.text;
    }
  } else if (model.api === "chat") {
    const stream = await streamChatCompletion(
      { model: model.id, messages: [{ role: "system", content: prompt }, ...messages] },
      { signal },
    );
    for await (const event of stream) {
      const text = event.choices?.[0]?.delta?.content;
      if (text) yield text;
    }
  } else {
    const stream = await streamResponse(
      { model: model.id, instructions: prompt, input: messages },
      { signal },
    );
    for await (const event of stream)
      if (event.type === "response.output_text.delta") yield event.delta;
  }
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { authenticateStudent, claimActivity } = await import("@/lib/student.server");
        const student = await authenticateStudent(request);
        if (!student)
          return new Response("Entre na sua conta para conversar com o professor.", {
            status: 401,
          });
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Pedido inválido", { status: 400 });
        const input = parsed.data;
        const { client, user } = student;
        const { data: existing, error } = await client
          .from("study_conversations")
          .select("messages,version")
          .eq("user_id", user.id)
          .maybeSingle();
        if (error) return new Response("Não foi possível carregar sua conversa.", { status: 500 });
        if ((existing?.version ?? 0) !== input.version)
          return new Response(
            "Sua conversa mudou em outro aparelho. Atualize a página antes de enviar.",
            { status: 409 },
          );
        const messages = savedMessagesSchema.parse(existing?.messages ?? []);
        const userMessage = {
          id: input.messageId,
          role: "user" as const,
          parts: [{ type: "text" as const, text: input.message }],
        };
        const history = [...messages, userMessage];
        const version = input.version + 1;
        try {
          const denied = await claimActivity(client);
          if (denied) return denied;
          const write = existing
            ? await client
                .from("study_conversations")
                .update({ messages: history, version, updated_at: new Date().toISOString() })
                .eq("user_id", user.id)
                .eq("version", input.version)
                .select("version")
                .maybeSingle()
            : await client
                .from("study_conversations")
                .insert({ user_id: user.id, messages: history, version })
                .select("version")
                .single();
          if (write.error || !write.data)
            return new Response("Sua conversa mudou. Atualize a página e tente novamente.", {
              status: 409,
            });
          const agentId = input.agent === "master" ? await classify(input.message) : input.agent;
          const agent = getAgent(agentId);
          const context = history
            .slice(-40)
            .map((message) => ({
              role: message.role,
              content: message.parts.map((part) => part.text).join(""),
            }));
          const encoder = new TextEncoder();
          const responseStream = answer(input.model, agent.prompt, context, request.signal);
          const first = await responseStream.next();
          const body = new ReadableStream<Uint8Array>({
            async start(controller) {
              let text = "";
              try {
                if (!first.done) {
                  text += first.value;
                  controller.enqueue(encoder.encode(first.value));
                }
                for await (const delta of responseStream) {
                  text += delta;
                  controller.enqueue(encoder.encode(delta));
                }
                if (!text) throw new Error("Empty answer");
                const assistant = {
                  id: crypto.randomUUID(),
                  role: "assistant" as const,
                  parts: [{ type: "text" as const, text }],
                  metadata: { agent: agent.id, model: input.model },
                };
                const { data: saved, error: saveError } = await client
                  .from("study_conversations")
                  .update({
                    messages: [...history, assistant],
                    version: version + 1,
                    updated_at: new Date().toISOString(),
                  })
                  .eq("user_id", user.id)
                  .eq("version", version)
                  .select("version")
                  .maybeSingle();
                if (saveError || !saved) throw new Error("Conversation save failed");
                controller.close();
              } catch (error) {
                console.error(
                  "Teacher failed",
                  error instanceof GatewayError ? error.code : "stream_or_save_error",
                );
                const message = error instanceof GatewayError && error.httpStatus === 402
                  ? "Créditos de IA esgotados. Sua pergunta permanece salva."
                  : "A resposta foi interrompida ou não pôde ser salva. Sua pergunta foi preservada.";
                controller.enqueue(encoder.encode(`\n[STUDY_ERROR]${message}`));
                controller.close();
              }
            },
          });
          return new Response(body, {
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "X-Agent": agent.id,
              "X-Model": input.model,
              "Cache-Control": "no-store",
            },
          });
        } catch (error) {
          const status = error instanceof GatewayError ? error.httpStatus : undefined;
          const message =
            status === 402
              ? "Créditos de IA esgotados."
              : status === 429
                ? "Muitas requisições, aguarde um pouco."
                : "Não foi possível responder agora. Sua pergunta permanece salva.";
          return new Response(message, { status: status ?? 500 });
        }
      },
    },
  },
});
