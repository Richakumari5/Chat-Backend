import app from "./app.js";
import { env } from "./config/env.config.js";
import { checkDatabaseReadiness } from "./database/readiness.js";
import { closePool } from "./database/pool.js";
import { logger } from "./utils/logger.js";

async function startServer(): Promise<void> {
  await checkDatabaseReadiness();

  const server = app.listen(env.PORT, env.HOST, () => {
    logger.info("Chat Backend API started", {
      host: env.HOST,
      port: env.PORT,
      environment: env.NODE_ENV,
    });
  });

  function shutdown(signal: string): void {
    logger.info("Graceful shutdown started", { signal });

    server.close(() => {
      void closePool().finally(() => process.exit(0));
    });
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error: unknown) => {
  logger.error("Server startup failed", {
    error: error instanceof Error ? error.message : "Unknown startup error",
  });
  void closePool().finally(() => process.exit(1));
});
