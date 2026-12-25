import { pool } from "../database/pool.js";
import type { Chat, ChatSummary } from "../types/chat.types.js";
import { logger } from "../utils/logger.js";
import { AppError } from "../utils/app-error.js";
import { HTTP_STATUS } from "../constants/http-status.constants.js";
import { ERROR_MESSAGES } from "../constants/messages.constants.js";
import { parseDatabaseId } from "../utils/database-id.js";

interface ChatRow {
  id: string;
  type: "direct" | "group";
  created_at: Date;
}

export class ChatRepository {
  // This repository contains PostgreSQL chat and membership queries only.
  public async createOrGetDirect(
    userAId: number,
    userBId: number,
  ): Promise<{ chat: Chat; created: boolean }> {
    // Sorting participants creates one canonical key, so reversed IDs resolve to the same chat.
    const firstUserId = Math.min(userAId, userBId);
    const secondUserId = Math.max(userAId, userBId);
    const client = await pool.connect();
    logger.debug("Starting direct chat transaction", {
      firstUserId,
      secondUserId,
    });

    try {
      // The unique index is the final concurrency guard for simultaneous chat creation requests.
      await client.query("BEGIN");

      const inserted = await client.query<ChatRow>(
        `INSERT INTO chats (type, direct_user_low, direct_user_high)
         VALUES ('direct', $1, $2)
         ON CONFLICT (direct_user_low, direct_user_high)
         WHERE type = 'direct'
         DO NOTHING
         RETURNING id, type, created_at`,
        [firstUserId, secondUserId],
      );

      const existing = await client.query<ChatRow>(
        `SELECT id, type, created_at
         FROM chats
         WHERE type = 'direct'
           AND direct_user_low = $1
           AND direct_user_high = $2`,
        [firstUserId, secondUserId],
      );
      const row = inserted.rows[0] ?? existing.rows[0];

      if (!row) {
        throw new AppError(HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_SERVER_ERROR);
      }

      if (inserted.rowCount === 1) {
        await client.query(
          `INSERT INTO chat_members (chat_id, user_id)
           VALUES ($1, $2), ($1, $3)
           ON CONFLICT DO NOTHING`,
          [row.id, firstUserId, secondUserId],
        );
      }

      await client.query("COMMIT");

      return {
        chat: { id: parseDatabaseId(row.id), type: row.type, createdAt: row.created_at },
        created: inserted.rowCount === 1,
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  public async getChat(chatId: number): Promise<Chat | null> {
    logger.debug("Loading chat from PostgreSQL", { chatId });
    const result = await pool.query<ChatRow>(
      "SELECT id, type, created_at FROM chats WHERE id = $1",
      [chatId],
    );
    const row = result.rows[0];

    return row ? { id: parseDatabaseId(row.id), type: row.type, createdAt: row.created_at } : null;
  }

  public async isMember(chatId: number, userId: number): Promise<boolean> {
    logger.debug("Checking chat membership", { chatId, userId });
    const result = await pool.query(
      "SELECT 1 FROM chat_members WHERE chat_id = $1 AND user_id = $2",
      [chatId, userId],
    );
    return result.rowCount === 1;
  }

  public async listForUser(userId: number): Promise<ChatSummary[]> {
    logger.debug("Loading user chat list", { userId });
    const result = await pool.query<{
      chat_id: string;
      member_ids: string[];
      created_at: Date;
    }>(
      `SELECT c.id AS chat_id,
              ARRAY_AGG(cm2.user_id ORDER BY cm2.user_id) AS member_ids,
              c.created_at
       FROM chats c
       JOIN chat_members cm ON cm.chat_id = c.id
       JOIN chat_members cm2 ON cm2.chat_id = c.id
       WHERE cm.user_id = $1
       GROUP BY c.id, c.created_at
       ORDER BY c.created_at DESC`,
      [userId],
    );

    return result.rows.map((row) => ({
      chatId: parseDatabaseId(row.chat_id),
      memberIds: row.member_ids.map(parseDatabaseId),
      createdAt: row.created_at,
    }));
  }
}
