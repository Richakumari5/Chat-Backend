import { randomUUID } from "node:crypto";

import type { RequestHandler } from "express";

import { logger } from "../utils/logger.js";
import { runWithRequestContext } from "../utils/request-context.js";

export const requestLogger: RequestHandler = (request, response, next): void => {
  // One correlation ID follows the request through logs and the response header.
  const requestId = request.header("x-request-id") ?? randomUUID();
  const startedAt = process.hrtime.bigint();

  response.setHeader("x-request-id", requestId);

  runWithRequestContext({ requestId }, () => {
    response.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;

      logger.info("HTTP request completed", {
        requestId,
        method: request.method,
        path: request.originalUrl,
        statusCode: response.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
      });
    });

    next();
  });
};
