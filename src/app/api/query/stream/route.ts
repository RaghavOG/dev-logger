import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/server/auth-helpers";
import { assertRepoOwnedByUser } from "@/server/ownership";
import { prisma } from "@/lib/prisma";
import { compactConversationIfNeeded } from "@/server/services/conversation.service";
import { runAgenticRag } from "@/server/services/agentic-rag.service";

const streamSchema = z.object({
  question: z.string().trim().min(1).max(2000),
  conversationId: z.string().optional(),
  repoId: z.string().optional(),
  chatModelId: z.string().optional(),
});

function sseEvent(event: string, data: unknown): Uint8Array {
  return new TextEncoder().encode(
    `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  );
}

export async function POST(request: NextRequest) {
  let userId: string;
  try {
    userId = await requireUserId();
  } catch {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let input: z.infer<typeof streamSchema>;
  try {
    input = streamSchema.parse(await request.json());
    await assertRepoOwnedByUser(userId, input.repoId);
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Invalid input" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const stream = new ReadableStream({
    async start(controller) {
      try {
        let conversation = input.conversationId
          ? await prisma.conversation.findFirst({
              where: { id: input.conversationId, userId },
            })
          : null;

        if (!conversation) {
          conversation = await prisma.conversation.create({
            data: {
              userId,
              title: input.question.slice(0, 60),
              repoId: input.repoId ?? null,
              chatModelId: input.chatModelId ?? null,
            },
          });
        }

        const priorMessages = await prisma.chatMessage.findMany({
          where: { conversationId: conversation.id },
          orderBy: { createdAt: "asc" },
          select: { role: true, content: true },
        });

        const { summary, recentHistory } = await compactConversationIfNeeded(
          userId,
          conversation,
          priorMessages
        );

        const history: Array<{ role: "user" | "assistant"; content: string }> = [
          ...(summary
            ? [{ role: "assistant" as const, content: `[Compacted summary]\n${summary}` }]
            : []),
          ...recentHistory,
        ];

        const userMsg = await prisma.chatMessage.create({
          data: {
            conversationId: conversation.id,
            role: "USER",
            content: input.question,
          },
        });

        const result = await runAgenticRag({
          userId,
          question: input.question,
          repoId: input.repoId ?? conversation.repoId ?? undefined,
          chatModelId: input.chatModelId ?? conversation.chatModelId ?? undefined,
          history,
          onProgress: (ev) => {
            controller.enqueue(sseEvent("progress", ev));
          },
        });

        const assistantMsg = await prisma.chatMessage.create({
          data: {
            conversationId: conversation.id,
            role: "ASSISTANT",
            content: result.answer,
            sources: result.sources as unknown as object,
            model: result.model,
            modelId: result.modelId,
          },
        });

        await prisma.conversation.update({
          where: { id: conversation.id },
          data: { updatedAt: new Date() },
        });

        controller.enqueue(
          sseEvent("done", {
            conversationId: conversation.id,
            userMessageId: userMsg.id,
            assistantMessageId: assistantMsg.id,
            answer: result.answer,
            sources: result.sources,
            model: result.model,
            modelId: result.modelId,
          })
        );
      } catch (err) {
        controller.enqueue(
          sseEvent("error", {
            error: err instanceof Error ? err.message : "Agentic RAG failed",
          })
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
