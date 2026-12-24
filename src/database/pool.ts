import pg from "pg";

import { env } from "../config/env.config.js";
import { logger } from "../utils/logger.js";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: env.DATABASE_POOL_MAX,
  idleTimeoutMillis: 30_000,
});

pool.on("error", (error: Error) => {
  logger.error("Unexpected PostgreSQL pool error", {
    error: error.message,
  });
});

export async function closePool(): Promise<void> {
  await pool.end();
}
