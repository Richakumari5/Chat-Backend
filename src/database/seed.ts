import { pool } from "./pool.js";
import { env } from "../config/env.config.js";
import { logger } from "../utils/logger.js";

const seedUsers = [
  ["Alice", "alice@example.test"],
  ["Bob", "bob@example.test"],
  ["Charlie", "charlie@example.test"],
] as const;

try {
  if (env.NODE_ENV === "production") {
    throw new Error("Database seeding is disabled in production");
  }

  for (const [name, email] of seedUsers) {
    await pool.query(
      `INSERT INTO users (name, email)
       VALUES ($1, $2)
       ON CONFLICT (email) DO NOTHING`,
      [name, email],
    );
  }

  logger.info("Seed users upserted", { userCount: seedUsers.length });
} finally {
  await pool.end();
}
