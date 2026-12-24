import type { Request, Response } from "express";
import type { ParsedQs } from "qs";

import { HTTP_STATUS } from "../constants/http-status.constants.js";
import { SUCCESS_MESSAGES } from "../constants/messages.constants.js";
import { ChatService } from "../services/chat.service.js";
import { logger } from "../utils/logger.js";
import { sendSuccess } from "../utils/api-response.js";
import type {
  CreateChatInput,
  LastSeenInput,
  ReadMessageInput,
  SendMessageInput,
} from "../validations/chat.validation.js";

const chatService = new ChatService();

// Controllers translate HTTP requests into service calls and standard API responses.

type EmptyParams = Record<string, string>;
type EmptyQuery = Record<string, string>;
type ChatParams = { chatId: string };
type MessageParams = { chatId: string; messageId: string };
type UserParams = { userId: string };

// POST /chat/create
export async function createChat(
  req: Request<EmptyParams, unknown, CreateChatInput, EmptyQuery>,
  res: Response,
): Promise<void> {
  const result = await chatService.createChat(req.body);
  const statusCode = result.created ? HTTP_STATUS.CREATED : HTTP_STATUS.OK;
  const message = result.created ? SUCCESS_MESSAGES.CHAT_CREATED : SUCCESS_MESSAGES.CHAT_RETRIEVED;

  logger.info("Direct chat creation requested", {
    chatId: result.chat.id,
    created: result.created,
  });

  sendSuccess(res, statusCode, message, { chatId: result.chat.id });
}

// POST /chat/:chatId/message/send
export async function sendMessage(
  req: Request<ChatParams, unknown, SendMessageInput>,
  res: Response,
): Promise<void> {
  const chatId = Number(req.params.chatId);
  const message = await chatService.sendMessage(chatId, req.body);

  logger.info("Message sent", { chatId, messageId: message.id });
  sendSuccess(res, HTTP_STATUS.CREATED, SUCCESS_MESSAGES.MESSAGE_SENT, { message });
}

// GET /chat/:chatId/messages
export async function getMessages(
  req: Request<ChatParams, unknown, EmptyParams, ParsedQs>,
  res: Response,
): Promise<void> {
  const chatId = Number(req.params.chatId);
  const cursorValue = req.query.cursor;
  const userId = req.authUserId;
  const limit = Number(req.query.limit);
  const cursor = typeof cursorValue === "string" ? cursorValue : undefined;
  const data = await chatService.listMessages(chatId, userId, limit, cursor);

  logger.debug("Messages fetched", {
    chatId,
    count: data.messages.length,
    hasNextPage: Boolean(data.nextCursor),
  });

  sendSuccess(res, HTTP_STATUS.OK, SUCCESS_MESSAGES.MESSAGES_FETCHED, data);
}

// POST /chat/:chatId/message/:messageId/read
export async function markRead(
  req: Request<MessageParams, unknown, ReadMessageInput>,
  res: Response,
): Promise<void> {
  await chatService.markRead(Number(req.params.chatId), req.params.messageId, req.body);
  sendSuccess(res, HTTP_STATUS.OK, SUCCESS_MESSAGES.MESSAGE_READ, null);
}

// POST /chat/:chatId/lastseen
export async function lastSeen(
  req: Request<ChatParams, unknown, LastSeenInput>,
  res: Response,
): Promise<void> {
  await chatService.lastSeen(Number(req.params.chatId), req.body);
  sendSuccess(res, HTTP_STATUS.OK, SUCCESS_MESSAGES.LAST_SEEN_UPDATED, null);
}

// GET /user/:userId/chats
export async function getUserChats(req: Request<UserParams>, res: Response): Promise<void> {
  const chats = await chatService.userChats(Number(req.params.userId));
  sendSuccess(res, HTTP_STATUS.OK, SUCCESS_MESSAGES.USER_CHATS_FETCHED, chats);
}
