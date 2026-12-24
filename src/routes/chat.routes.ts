import { Router } from "express";

import {
  createChat,
  getMessages,
  getUserChats,
  lastSeen,
  markRead,
  sendMessage,
} from "../controllers/chat.controller.js";
import { ROUTES } from "../constants/routes.constants.js";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  authorizeChatCreation,
  authorizeAuthenticatedUser,
  authorizeRequestUser,
} from "../middleware/authorization.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { asyncHandler } from "../utils/async-handler.js";
import {
  createChatSchema,
  getMessagesSchema,
  lastSeenSchema,
  readMessageSchema,
  sendMessageSchema,
  userChatsSchema,
} from "../validations/chat.validation.js";

export const chatRouter = Router();

// Routes compose authentication, validation, authorization, and transport handlers.

// POST /chat/create - create a direct chat or return the existing one.
chatRouter.post(
  ROUTES.CHAT.CREATE,
  authenticate,
  validate(createChatSchema),
  authorizeChatCreation,
  asyncHandler(createChat),
);

// POST /chat/:chatId/message/send - persist a new message for a chat member.
chatRouter.post(
  ROUTES.CHAT.SEND_MESSAGE,
  authenticate,
  validate(sendMessageSchema),
  authorizeRequestUser,
  asyncHandler(sendMessage),
);

// GET /chat/:chatId/messages - return a chronological, cursor-paginated message page.
chatRouter.get(
  ROUTES.CHAT.GET_MESSAGES,
  authenticate,
  validate(getMessagesSchema),
  authorizeAuthenticatedUser,
  asyncHandler(getMessages),
);

// POST /chat/:chatId/message/:messageId/read - idempotently record a read receipt.
chatRouter.post(
  ROUTES.CHAT.MARK_READ,
  authenticate,
  validate(readMessageSchema),
  authorizeRequestUser,
  asyncHandler(markRead),
);

// POST /chat/:chatId/lastseen - advance a member's last-seen message atomically.
chatRouter.post(
  ROUTES.CHAT.LAST_SEEN,
  authenticate,
  validate(lastSeenSchema),
  authorizeRequestUser,
  asyncHandler(lastSeen),
);

export const userRouter = Router();

// GET /user/:userId/chats - list chats and members visible to the authenticated user.
userRouter.get(
  ROUTES.USER.GET_CHATS,
  authenticate,
  validate(userChatsSchema),
  authorizeRequestUser,
  asyncHandler(getUserChats),
);
