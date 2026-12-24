import { z } from "zod";

import { APP_CONSTANTS } from "../constants/app.constants.js";

const userIdSchema = z.coerce.number().int().positive();
const chatIdSchema = z.coerce.number().int().positive();
const messageIdSchema = z.string().trim().min(1).max(150);

export const createChatSchema = z.object({
  body: z.object({
    userAId: userIdSchema,
    userBId: userIdSchema,
  }),
  params: z.object({}),
  query: z.object({}),
});

export const sendMessageSchema = z.object({
  params: z.object({ chatId: chatIdSchema }),
  body: z.object({
    senderId: userIdSchema,
    text: z.string().trim().min(1).max(APP_CONSTANTS.MAX_MESSAGE_LENGTH),
  }),
  query: z.object({}),
});

export const getMessagesSchema = z.object({
  params: z.object({ chatId: chatIdSchema }),
  body: z.object({}),
  query: z.object({
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(APP_CONSTANTS.MAX_MESSAGE_LIMIT)
      .default(APP_CONSTANTS.DEFAULT_MESSAGE_LIMIT),
    cursor: z.string().trim().min(1).optional(),
    userId: userIdSchema.optional(),
  }),
});

export const readMessageSchema = z.object({
  params: z.object({ chatId: chatIdSchema, messageId: messageIdSchema }),
  body: z.object({ userId: userIdSchema }),
  query: z.object({}),
});

export const lastSeenSchema = z.object({
  params: z.object({ chatId: chatIdSchema }),
  body: z.object({ userId: userIdSchema, messageId: messageIdSchema }),
  query: z.object({}),
});

export const userChatsSchema = z.object({
  params: z.object({ userId: userIdSchema }),
  body: z.object({}),
  query: z.object({}),
});

export type CreateChatInput = z.infer<typeof createChatSchema>["body"];
export type SendMessageInput = z.infer<typeof sendMessageSchema>["body"];
export type ReadMessageInput = z.infer<typeof readMessageSchema>["body"];
export type LastSeenInput = z.infer<typeof lastSeenSchema>["body"];
