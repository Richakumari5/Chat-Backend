import { pool } from "../database/pool.js";
import { logger } from "../utils/logger.js";

export class UserRepository {
  // UserRepository is the only layer that reads application users from PostgreSQL.
  public async exists(userId: number): Promise<boolean> {
    logger.debug("Checking user existence", { userId });
    const result = await pool.query("SELECT 1 FROM users WHERE id = $1", [userId]);
    return result.rowCount === 1;
  }

  public async findIdByFirebaseUid(firebaseUid: string): Promise<number | null> {
    logger.debug("Resolving application user from Firebase UID");

    const result = await pool.query<{ id: number }>(
      "SELECT id FROM users WHERE firebase_uid = $1",
      [firebaseUid],
    );

    return result.rows[0]?.id ?? null;
  }
}
