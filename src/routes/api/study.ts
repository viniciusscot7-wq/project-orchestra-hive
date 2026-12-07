import { createFileRoute } from "@tanstack/react-router";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { studyRequestSchema, type StudyRequest } from "@/lib/study";

const levelText = {
  fundamental: "ensino fundamental (adolescente)",
  medio: "ensino médio / ENEM",
  adulto: "adulto (faculdade, concursos ou trabalho)",
};

const str = { type: "string" } as const;
const schemas = {
  quiz: {
    type: "object",
    additionalProperties: false,
    required: ["questions"],
    properties: {
      questions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["question", "options", "answer", "explanation"],
          properties: {
            question: str,
            options: { type: "array", items: str },
            answer: { type: "integer" },
            explanation: str,
          },
        },
      },
    },
  },
  flashcards: {
    type: "object",
    additionalProperties: false,
    required: ["cards"],
    properties: {
      cards: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["front", "back"],
          properties: { front: str, back: str },
        },
      },
    },
  },
  plan: {
    type: "object",
    additionalProperties: false,
    required: ["title", "weeks"],
    properties: {
      title: str,
      weeks: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["week", "focus", "tasks"],
          properties: {
            week: { type: "integer" },
            focus: str,
            tasks: { type: "array", items: str },
          },
        },
      },
    },
  },
};

function prompt(d: StudyRequest) {
  const lvl = levelText[d.level];
  if (d.kind === "quiz")
    return `Crie ${d.count} questões de múltipla escolha (4 alternativas, answer = índice 0-3 da correta) sobre "${d.topic}" para nível ${lvl}. Explique brevemente a resposta.`;
  if (d.kind === "flashcards")
    return `Crie ${d.count} flashcards sobre "${d.topic}" para nível ${lvl}. Frente: pergunta ou termo curto. Verso: resposta objetiva.`;
  return `Monte um plano de estudos de ${d.count} semanas para o objetivo "${d.topic}", nível ${lvl}. Disponibilidade/observações: ${d.extra || "não informado"}. Cada semana com foco e 3 a 6 tarefas práticas.`;
}

export const Route = createFileRoute("/api/study")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { authenticateStudent, claimActivity } = await import("@/lib/student.server");
        const student = await authenticateStudent(request);
        if (!student) return new Response("Entre na sua conta para estudar.", { status: 401 });
        const parsed = studyRequestSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Pedido inválido", { status: 400 });
        const d = parsed.data;
        try {
          const denied = await claimActivity(student.client);
          if (denied) return denied;
          const stream = await streamResponse({
            model: "openai/gpt-6.1-sol",
            instructions: "Você cria material de estudo correto e didático em português do Brasil.",
            input: prompt(d),
            text: {
              format: { type: "json_schema", name: d.kind, strict: true, schema: schemas[d.kind] },
            },
          });
          const encoder = new TextEncoder();
          const body = new ReadableStream<Uint8Array>({
            async start(controller) {
              try {
                for await (const event of stream) {
                  if (event.type === "response.output_text.delta")
                    controller.enqueue(encoder.encode(event.delta));
                }
                controller.close();
              } catch (error) {
                console.error(
                  "Study stream failed",
                  error instanceof GatewayError ? error.code : "stream_error",
                );
                controller.enqueue(encoder.encode('\n[STUDY_ERROR]Não foi possível concluir o material.'));
                controller.close();
              }
            },
          });
          return new Response(body, {
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "no-store",
            },
          });
        } catch (err) {
          const status = err instanceof GatewayError ? err.httpStatus : undefined;
          const msg =
            status === 402
              ? "Créditos de IA esgotados."
              : status === 429
                ? "Muitas requisições, aguarde um pouco."
                : "Não foi possível gerar agora. Tente novamente.";
          return new Response(msg, { status: status ?? 500 });
        }
      },
    },
  },
});
