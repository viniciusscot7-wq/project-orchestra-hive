import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { ChatStatus } from "ai";
import { conversationOptions } from "@/lib/student.queries";
import { type StudyMessage, textOf } from "@/lib/study-messages";
import { supabase } from "@/integrations/supabase/client";
import { AGENTS, getAgent, type AgentId } from "@/lib/agents";
import { MODELS, DEFAULT_MODEL, getModel, type ModelId } from "@/lib/models";
import { Brand, StudyNav } from "@/components/StudyNav";
import { StudentAccount, TrialNotice } from "@/components/StudentAccount";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Button } from "@/components/ui/button";
import { Copy, Check } from "lucide-react";

export const Route = createFileRoute("/_authenticated/professor")({
  validateSearch: (s: Record<string, unknown>) => ({
    topic: typeof s["topic"] === "string" ? s["topic"].slice(0, 300) : "",
  }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(conversationOptions(context.studentId)),
  head: () => ({
    meta: [
      { title: "Professor de IA — Estudaí" },
      {
        name: "description",
        content: "Tire dúvidas com professores de IA e retome sua conversa em qualquer aparelho.",
      },
      { property: "og:title", content: "Professor de IA — Estudaí" },
      {
        property: "og:description",
        content: "Aprenda no seu ritmo, com explicações passo a passo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => (
    <main className="grid min-h-dvh place-content-center gap-4 bg-background p-6 text-foreground">
      <h1>Não foi possível carregar sua conversa.</h1>
      <Button onClick={() => window.location.reload()}>Tentar novamente</Button>
      <Link to="/">Voltar aos estudos</Link>
    </main>
  ),
  notFoundComponent: () => <Link to="/">Voltar aos estudos</Link>,
  component: Professor,
});
function Professor() {
  const { studentId } = Route.useRouteContext();
  const { topic } = Route.useSearch();
  const options = conversationOptions(studentId);
  const { data } = useSuspenseQuery(options);
  const [messages, setMessages] = useState<StudyMessage[]>(data.messages);
  const [input, setInput] = useState(topic);
  const [agent, setAgent] = useState<AgentId>("master");
  const [model, setModel] = useState<ModelId>(DEFAULT_MODEL);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const controller = useRef<AbortController | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const queryClient = useQueryClient();
  const busy = status === "submitted" || status === "streaming";
  useEffect(() => {
    if (!busy) {
      setMessages(data.messages);
      textarea.current?.focus();
    }
  }, [data.messages, busy]);
  useEffect(() => {
    setInput(topic);
    textarea.current?.focus();
  }, [topic]);
  async function copy(message: StudyMessage) {
    try {
      await navigator.clipboard.writeText(textOf(message));
      setCopied(message.id);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setError("Não foi possível copiar.");
    }
  }
  const last = messages.at(-1);
  const showFollowUps = !busy && last?.role === "assistant" && Boolean(textOf(last));
  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const { data: auth } = await supabase.auth.getSession();
    if (!auth.session) {
      setError("Entre novamente na sua conta.");
      return;
    }
    const id = crypto.randomUUID();
    const assistantId = crypto.randomUUID();
    setMessages((previous) => [
      ...previous,
      { id, role: "user", parts: [{ type: "text", text: content }] },
      { id: assistantId, role: "assistant", parts: [{ type: "text", text: "" }] },
    ]);
    setInput("");
    setStatus("submitted");
    setError("");
    textarea.current?.focus();
    const abort = new AbortController();
    controller.current = abort;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.session.access_token}`,
        },
        body: JSON.stringify({
          agent,
          model,
          message: content,
          messageId: id,
          version: data.version,
        }),
        signal: abort.signal,
      });
      if (!response.ok || !response.body)
        throw new Error((await response.text()) || "A resposta chegou vazia.");
      const metadata = {
        agent: response.headers.get("X-Agent") ?? agent,
        model: response.headers.get("X-Model") ?? model,
      };
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        text += decoder.decode(chunk.value, { stream: true });
        if (text.includes("\n[STUDY_ERROR]")) {
          throw new Error(text.split("\n[STUDY_ERROR]")[1] ?? "Resposta interrompida.");
        }
        setStatus("streaming");
        setMessages((previous) =>
          previous.map((message) =>
            message.id === assistantId
              ? { ...message, metadata, parts: [{ type: "text", text }] }
              : message,
          ),
        );
      }
    } catch (error) {
      const stopped = abort.signal.aborted;
      setError(
        stopped
          ? "Resposta interrompida. Sua pergunta permanece salva."
          : error instanceof Error
            ? error.message
            : "Não foi possível responder.",
      );
    } finally {
      await queryClient.invalidateQueries({ queryKey: options.queryKey });
      await queryClient.invalidateQueries({ queryKey: ["study-account"] });
      controller.current = null;
      setStatus("ready");
      textarea.current?.focus();
    }
  }
  return (
    <div className="flex h-dvh flex-col bg-background text-foreground md:flex-row">
      <aside className="shrink-0 border-b border-sidebar-border bg-sidebar p-4 md:flex md:w-64 md:flex-col md:gap-5 md:border-r md:border-b-0">
        <Link to="/">
          <Brand />
        </Link>
        <div className="mt-3 md:mt-0">
          <StudyNav />
        </div>
        <div className="hidden md:mt-auto md:block">
          <StudentAccount />
        </div>
      </aside>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <TrialNotice />
        <header className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
          <select
            aria-label="Professor"
            value={agent}
            onChange={(e) => setAgent(getAgent(e.target.value).id)}
            disabled={busy}
            className="min-w-0 max-w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
          >
            {AGENTS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Escolha a IA"
            value={model}
            onChange={(e) => setModel(getModel(e.target.value).id)}
            disabled={busy}
            className="min-w-0 max-w-full rounded-md border border-input bg-card px-3 py-2 text-sm md:ml-auto"
          >
            {["OpenAI", "Anthropic", "Google"].map((by) => (
              <optgroup key={by} label={by}>
                {MODELS.filter((m) => m.by === by).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </header>
        <Conversation className="min-h-0">
          <ConversationContent className="mx-auto w-full max-w-3xl px-5 py-8">
            {messages.length === 0 && (
              <div className="py-8">
                <img src="/study-mark.svg" alt="" className="mb-5 size-12" />
                <h1 className="font-display text-3xl font-bold">Qual é a sua dúvida?</h1>
                <p className="mt-3 text-muted-foreground">
                  Matemática, idiomas, concursos… vamos aprender juntos.
                </p>
                <div className="mt-6 grid gap-2 sm:grid-cols-2">
                  {[
                    "Me explique frações com um exemplo",
                    "Como começar uma redação do ENEM?",
                    "Quero praticar inglês",
                    "O que foi a Revolução Francesa?",
                  ].map((suggestion) => (
                    <Button
                      key={suggestion}
                      variant="outline"
                      className="h-auto justify-start whitespace-normal py-3 text-left"
                      onClick={() => void send(suggestion)}
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message) => (
              <Message key={message.id} from={message.role} className="max-w-full">
                {message.role === "assistant" && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-medium text-primary">
                      {getAgent(message.metadata?.agent ?? agent).name}
                    </span>
                    {message.metadata && <span>{getModel(message.metadata.model).name}</span>}
                  </div>
                )}
                <MessageContent
                  className={
                    message.role === "user" ? "bg-secondary text-secondary-foreground" : "w-full"
                  }
                >
                  {message.parts.map((part, index) =>
                    part.type === "text" ? (
                      <MessageResponse
                        key={index}
                        isAnimating={busy && message.id === messages.at(-1)?.id}
                      >
                        {part.text}
                      </MessageResponse>
                    ) : null,
                  )}
                  {message.role === "assistant" && !textOf(message) && busy && (
                    <Shimmer>Pensando na sua dúvida…</Shimmer>
                  )}
                </MessageContent>
                {message.role === "assistant" && textOf(message) && !(busy && message.id === last?.id) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-fit px-2 text-xs text-muted-foreground"
                    onClick={() => void copy(message)}
                  >
                    {copied === message.id ? <Check /> : <Copy />}
                    {copied === message.id ? "Copiado" : "Copiar"}
                  </Button>
                )}
              </Message>
            ))}
            {showFollowUps && (
              <div className="flex flex-wrap gap-2">
                {[
                  "Explique de outro jeito",
                  "Me dê um exemplo",
                  "Faça 3 perguntas para eu treinar",
                  "Resuma em tópicos",
                ].map((q) => (
                  <Button
                    key={q}
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => void send(q)}
                  >
                    {q}
                  </Button>
                ))}
              </div>
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
        {error && (
          <p role="alert" className="mx-auto w-full max-w-3xl px-5 pb-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="mx-auto w-full max-w-3xl px-5 pb-5">
          <PromptInput onSubmit={({ text }) => send(text)}>
            <PromptInputTextarea
              ref={textarea}
              autoFocus
              value={input}
              maxLength={20000}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Mensagem"
              placeholder="Escreva sua dúvida…"
            />
            <PromptInputFooter className="justify-end">
              <PromptInputSubmit
                status={status}
                onStop={() => controller.current?.abort()}
                disabled={!busy && !input.trim()}
                aria-label={busy ? "Parar resposta" : "Enviar"}
              />
            </PromptInputFooter>
          </PromptInput>
        </div>
      </main>
    </div>
  );
}
