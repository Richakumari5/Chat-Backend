import { HTTP_STATUS } from "../constants/http-status.constants.js";
import { ERROR_MESSAGES } from "../constants/messages.constants.js";
import { ChatRepository } from "../repositories/chat.repository.js";
import { MessageRepository } from "../repositories/message.repository.js";
import { UserRepository } from "../repositories/user.repository.js";
import { AppError } from "../utils/app-error.js";
import { logger } from "../utils/logger.js";
import type {
  CreateChatInput,
  LastSeenInput,
  ReadMessageInput,
  SendMessageInput,
} from "../validations/chat.validation.js";

export class ChatService {
  public constructor(
    private readonly chatRepository = new ChatRepository(),
    private readonly userRepository = new UserRepository(),
    private readonly messageRepository = new MessageRepository(),
  ) {}

  // Services own business rules and coordinate PostgreSQL and Firestore repositories.

  private async requireUser(userId: number): Promise<void> {
    if (!(await this.userRepository.exists(userId))) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.USER_NOT_FOUND);
    }
  }

  private async requireChatMember(chatId: number, userId: number): Promise<void> {
    if (!(await this.chatRepository.isMember(chatId, userId))) {
      throw new AppError(HTTP_STATUS.FORBIDDEN, ERROR_MESSAGES.NOT_CHAT_MEMBER);
    }
  }

  // POST /chat/create: validate users, prevent self-chat, and deduplicate direct chats.
  public async createChat(input: CreateChatInput) {
    logger.debug("Creating or retrieving direct chat", {
      userAId: input.userAId,
      userBId: input.userBId,
    });
    if (input.userAId === input.userBId) {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, ERROR_MESSAGES.SELF_CHAT_NOT_ALLOWED);
    }

    await Promise.all([this.requireUser(input.userAId), this.requireUser(input.userBId)]);
    return this.chatRepository.createOrGetDirect(input.userAId, input.userBId);
  }

  // POST /chat/:chatId/message/send: enforce membership before writing to Firestore.
  public async sendMessage(chatId: number, input: SendMessageInput) {
    logger.debug("Validating message sender membership", {
      chatId,
      senderId: input.senderId,
    });
    if (!(await this.chatRepository.getChat(chatId))) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.CHAT_NOT_FOUND);
    }

    await this.requireChatMember(chatId, input.senderId);
    return this.messageRepository.create(chatId, input.senderId, input.text);
  }

  // GET /chat/:chatId/messages: enforce membership and coordinate cursor pagination.
  public async listMessages(
    chatId: number,
    userId: number | undefined,
    limit: number,
    cursor?: string,
  ) {
    if (!(await this.chatRepository.getChat(chatId))) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.CHAT_NOT_FOUND);
    }

    if (userId !== undefined) {
      await this.requireChatMember(chatId, userId);
    }

    return this.messageRepository.list(chatId, limit, cursor);
  }

  // POST /chat/:chatId/message/:messageId/read: verify membership and mark read idempotently.
  public async markRead(chatId: number, messageId: string, input: ReadMessageInput): Promise<void> {
    logger.debug("Marking message as read", { chatId, messageId, userId: input.userId });
    await this.requireChatMember(chatId, input.userId);

    if (!(await this.messageRepository.get(chatId, messageId))) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.MESSAGE_NOT_FOUND);
    }

    await this.messageRepository.markRead(chatId, messageId, input.userId);
  }

  // POST /chat/:chatId/lastseen: verify membership and prevent last-seen regression.
  public async lastSeen(chatId: number, input: LastSeenInput): Promise<void> {
    logger.debug("Updating last-seen message", {
      chatId,
      messageId: input.messageId,
      userId: input.userId,
    });
    await this.requireChatMember(chatId, input.userId);

    if (!(await this.messageRepository.get(chatId, input.messageId))) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.MESSAGE_NOT_FOUND);
    }

    await this.messageRepository.updateLastSeen(chatId, input.userId, input.messageId);
  }

  // GET /user/:userId/chats: return PostgreSQL-backed chat memberships.
  public async userChats(userId: number) {
    await this.requireUser(userId);
    return this.chatRepository.listForUser(userId);
  }
}
