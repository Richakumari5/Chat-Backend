import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { pool } from "./pool.js";
import { logger } from "../utils/logger.js";

const databaseDirectory = path.dirname(fileURLToPath(import.meta.url));
const client = await pool.connect();

try {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const migrationDirectory = path.join(databaseDirectory, "migrations");
  const migrationFiles = (await fs.readdir(migrationDirectory))
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const migrationFile of migrationFiles) {
    // Filenames provide deterministic ordering; schema_migrations makes execution repeatable.
    const existingMigration = await client.query(
      "SELECT 1 FROM schema_migrations WHERE filename = $1",
      [migrationFile],
    );

    if (existingMigration.rowCount === 1) {
      logger.debug("Database migration already applied", { migrationFile });
      continue;
    }

    const migrationPath = path.join(migrationDirectory, migrationFile);
    const migrationSql = await fs.readFile(migrationPath, "utf8");

    await client.query("BEGIN");
    await client.query(migrationSql);
    await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [migrationFile]);
    await client.query("COMMIT");
    logger.info("Database migration completed", { migrationFile });
  }
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
