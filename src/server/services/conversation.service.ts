import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertRepoOwnedByUser } from "@/server/ownership";
import {
  answerQuestion,
  querySchema,
  type QuerySource,
} from "@/server/services/query.service";

export const createConversationSchema = z.object({
  title: z.string().trim().max(120).optional(),
  repoId: z.string().optional(),
  chatModelId: z.string().optional(),
});

export const updateConversationSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  repoId: z.string().nullable().optional(),
});

export const sendMessageSchema = z.object({
  question: z.string().trim().min(1).max(2000),
  conversationId: z.string().optional(),
  repoId: z.string().optional(),
  chatModelId: z.string().optional(),
  embeddingModelId: z.string().optional(),
});

function titleFromQuestion(question: string): string {
  const cleaned = question.replace(/\s+/g, " ").trim();
  if (cleaned.length <= 56) return cleaned;
  return `${cleaned.slice(0, 56)}…`;
}

export async function listConversations(userId: string) {
  return prisma.conversation.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      repoId: true,
      chatModelId: true,
      createdAt: true,
      updatedAt: true,
      repo: { select: { name: true } },
      _count: { select: { messages: true } },
    },
  });
}

export async function getConversation(userId: string, id: string) {
  return prisma.conversation.findFirst({
    where: { id, userId },
    include: {
      repo: { select: { id: true, name: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
}

export async function createConversation(
  userId: string,
  input: z.infer<typeof createConversationSchema> = {}
) {
  await assertRepoOwnedByUser(userId, input.repoId);

  return prisma.conversation.create({
    data: {
      userId,
      title: input.title ?? "New chat",
      repoId: input.repoId ?? null,
      chatModelId: input.chatModelId ?? null,
    },
  });
}

export async function updateConversation(
  userId: string,
  id: string,
  input: z.infer<typeof updateConversationSchema>
) {
  await assertRepoOwnedByUser(userId, input.repoId);

  const existing = await prisma.conversation.findFirst({ where: { id, userId } });
  if (!existing) return null;

  return prisma.conversation.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.repoId !== undefined ? { repoId: input.repoId } : {}),
    },
  });
}

export async function deleteConversation(userId: string, id: string) {
  const existing = await prisma.conversation.findFirst({ where: { id, userId } });
  if (!existing) return false;
  await prisma.conversation.delete({ where: { id } });
  return true;
}

/**
 * Send a message in a conversation: persist the user turn, run RAG with
 * prior turns as chat history, persist the assistant reply.
 */
export async function sendMessage(
  userId: string,
  input: z.infer<typeof sendMessageSchema>
) {
  let conversationId = input.conversationId;
  let conversation = conversationId
    ? await prisma.conversation.findFirst({ where: { id: conversationId, userId } })
    : null;

  if (!conversation) {
    conversation = await createConversation(userId, {
      repoId: input.repoId,
      chatModelId: input.chatModelId,
      title: titleFromQuestion(input.question),
    });
    conversationId = conversation.id;
  }

  const repoId = input.repoId ?? conversation.repoId ?? undefined;
  const chatModelId = input.chatModelId ?? conversation.chatModelId ?? undefined;

  const priorMessages = await prisma.chatMessage.findMany({
    where: { conversationId: conversationId! },
    orderBy: { createdAt: "asc" },
    take: 20,
  });

  const history = priorMessages.map((m) => ({
    role: m.role === "USER" ? ("user" as const) : ("assistant" as const),
    content: m.content,
  }));

  const userMessage = await prisma.chatMessage.create({
    data: {
      conversationId: conversationId!,
      role: "USER",
      content: input.question,
    },
  });

  const result = await answerQuestion(userId, {
    question: input.question,
    repoId,
    chatModelId,
    embeddingModelId: input.embeddingModelId,
    history,
  });

  const assistantMessage = await prisma.chatMessage.create({
    data: {
      conversationId: conversationId!,
      role: "ASSISTANT",
      content: result.answer,
      sources: result.sources as unknown as object,
      model: result.model,
      modelId: result.modelId,
    },
  });

  const isFirstExchange = priorMessages.length === 0;
  await prisma.conversation.update({
    where: { id: conversationId! },
    data: {
      updatedAt: new Date(),
      ...(repoId !== undefined ? { repoId: repoId || null } : {}),
      ...(chatModelId ? { chatModelId } : {}),
      ...(isFirstExchange && conversation.title === "New chat"
        ? { title: titleFromQuestion(input.question) }
        : {}),
    },
  });

  return {
    conversationId: conversationId!,
    userMessageId: userMessage.id,
    assistantMessageId: assistantMessage.id,
    answer: result.answer,
    sources: result.sources,
    model: result.model,
    modelId: result.modelId,
  };
}

export function mapMessageSources(sources: unknown): QuerySource[] {
  if (!Array.isArray(sources)) return [];
  return sources as QuerySource[];
}
