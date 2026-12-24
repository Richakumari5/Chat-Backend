import { FieldValue, Timestamp } from "firebase-admin/firestore";

import { getFirestoreDb } from "../config/firebase.config.js";
import { FIRESTORE_COLLECTIONS } from "../constants/firestore.constants.js";
import { HTTP_STATUS } from "../constants/http-status.constants.js";
import { ERROR_MESSAGES } from "../constants/messages.constants.js";
import type { FirestoreMessage, MessagePage } from "../types/chat.types.js";
import { AppError } from "../utils/app-error.js";
import { logger } from "../utils/logger.js";

function messagesRef(chatId: number) {
  return getFirestoreDb()
    .collection(FIRESTORE_COLLECTIONS.CHATS)
    .doc(String(chatId))
    .collection(FIRESTORE_COLLECTIONS.MESSAGES);
}

function toIso(value: unknown): string | null {
  return value instanceof Timestamp ? value.toDate().toISOString() : null;
}

function toReadAt(value: unknown): Record<string, string | null> {
  if (!value || typeof value !== "object") {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value).map(([userId, readAt]) => [userId, toIso(readAt)]),
  );
}

export class MessageRepository {
  // This repository isolates Firestore message, receipt, and last-seen operations.
  public async create(chatId: number, senderId: number, text: string): Promise<FirestoreMessage> {
    logger.debug("Creating Firestore message", { chatId, senderId });
    const reference = messagesRef(chatId).doc();

    await reference.set({
      chatId,
      senderId,
      text,
      createdAt: FieldValue.serverTimestamp(),
      readBy: [],
    });

    return {
      id: reference.id,
      chatId,
      senderId,
      text,
      createdAt: new Date().toISOString(),
      readBy: [],
      readAt: {},
    };
  }

  public async get(chatId: number, messageId: string) {
    logger.debug("Loading Firestore message", { chatId, messageId });
    const snapshot = await messagesRef(chatId).doc(messageId).get();
    return snapshot.exists ? snapshot : null;
  }

  public async list(chatId: number, limit: number, cursor?: string): Promise<MessagePage> {
    // Fetch newest-first for efficient pagination, then reverse only the returned page for chronology.
    logger.debug("Loading Firestore message page", { chatId, limit, hasCursor: Boolean(cursor) });
    let query = messagesRef(chatId)
      .orderBy("createdAt", "desc")
      .orderBy("__name__", "desc")
      .limit(limit + 1);

    if (cursor) {
      const cursorSnapshot = await messagesRef(chatId).doc(cursor).get();

      if (!cursorSnapshot.exists) {
        throw new AppError(HTTP_STATUS.BAD_REQUEST, ERROR_MESSAGES.CURSOR_INVALID);
      }

      query = query.startAfter(cursorSnapshot);
    }

    const snapshot = await query.get();
    const hasNextPage = snapshot.docs.length > limit;
    const pageDocuments = snapshot.docs.slice(0, limit);
    const orderedDocuments = [...pageDocuments].reverse();

    const messages = orderedDocuments.map((document) => {
      const data = document.data();

      return {
        id: document.id,
        chatId,
        senderId: data.senderId as number,
        text: data.deletedAt ? "" : (data.text as string),
        createdAt: toIso(data.createdAt),
        readBy: Array.isArray(data.readBy) ? (data.readBy as number[]) : [],
        readAt: toReadAt(data.readAt),
      };
    });

    return {
      messages,
      nextCursor: hasNextPage ? (pageDocuments[pageDocuments.length - 1]?.id ?? null) : null,
    };
  }

  public async markRead(chatId: number, messageId: string, userId: number): Promise<void> {
    // The transaction makes repeated read requests idempotent and preserves the first read timestamp.
    logger.debug("Updating Firestore read receipt", { chatId, messageId, userId });
    const reference = messagesRef(chatId).doc(messageId);
    const database = getFirestoreDb();

    await database.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(reference);

      if (!snapshot.exists) {
        throw new AppError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.MESSAGE_NOT_FOUND);
      }

      const existingReadBy = Array.isArray(snapshot.data()?.readBy)
        ? (snapshot.data()?.readBy as number[])
        : [];

      if (!existingReadBy.includes(userId)) {
        transaction.update(reference, {
          readBy: [...existingReadBy, userId],
          [`readAt.${userId}`]: FieldValue.serverTimestamp(),
        });
      }
    });
  }

  public async updateLastSeen(chatId: number, userId: number, messageId: string): Promise<void> {
    // Compare timestamps inside a transaction so older concurrent requests cannot move last-seen backwards.
    logger.debug("Updating Firestore last-seen state", { chatId, messageId, userId });
    const database = getFirestoreDb();
    const messageReference = messagesRef(chatId).doc(messageId);
    const lastSeenReference = database
      .collection(FIRESTORE_COLLECTIONS.CHATS)
      .doc(String(chatId))
      .collection(FIRESTORE_COLLECTIONS.LAST_SEEN)
      .doc(String(userId));

    await database.runTransaction(async (transaction) => {
      const [messageSnapshot, currentSnapshot] = await Promise.all([
        transaction.get(messageReference),
        transaction.get(lastSeenReference),
      ]);

      if (!messageSnapshot.exists) {
        throw new AppError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.MESSAGE_NOT_FOUND);
      }

      const previousCreatedAt = currentSnapshot.data()?.messageCreatedAt as Timestamp | undefined;
      const nextCreatedAt = messageSnapshot.data()?.createdAt as Timestamp | undefined;

      if (
        !previousCreatedAt ||
        !nextCreatedAt ||
        nextCreatedAt.toMillis() >= previousCreatedAt.toMillis()
      ) {
        transaction.set(
          lastSeenReference,
          {
            messageId,
            messageCreatedAt: nextCreatedAt ?? FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true },
        );
      }
    });
  }
}
