import { pool } from "./pool.js";

export async function checkDatabaseReadiness(): Promise<void> {
  await pool.query("SELECT 1");
}
