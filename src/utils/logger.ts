import { env } from "../config/env.config.js";
import { getRequestContext } from "./request-context.js";

type LogLevel = "debug" | "info" | "warn" | "error";

const levelPriority: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function write(level: LogLevel, message: string, context?: Record<string, unknown>): void {
  if (levelPriority[level] < levelPriority[env.LOG_LEVEL]) {
    return;
  }

  const requestContext = getRequestContext();
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: "chat-backend",
    ...(requestContext ?? {}),
    message,
    ...context,
  };

  const output = JSON.stringify(entry);

  if (level === "error") {
    console.error(output);
    return;
  }

  console.log(output);
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>): void =>
    write("debug", message, context),
  info: (message: string, context?: Record<string, unknown>): void =>
    write("info", message, context),
  warn: (message: string, context?: Record<string, unknown>): void =>
    write("warn", message, context),
  error: (message: string, context?: Record<string, unknown>): void =>
    write("error", message, context),
};
