import type { ErrorRequestHandler, RequestHandler } from "express";
import { HTTP_STATUS } from "../constants/http-status.constants.js";
import { ERROR_MESSAGES } from "../constants/messages.constants.js";
import { AppError } from "../utils/app-error.js";
import { logger } from "../utils/logger.js";

export const notFoundHandler: RequestHandler = (_req, res): void => {
  res
    .status(HTTP_STATUS.NOT_FOUND)
    .json({ success: false, message: ERROR_MESSAGES.ROUTE_NOT_FOUND });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next): void => {
  // The error boundary keeps internal implementation details out of client responses.
  if (error instanceof SyntaxError && "body" in error) {
    logger.warn("Malformed JSON request body");
    res
      .status(HTTP_STATUS.BAD_REQUEST)
      .json({ success: false, message: ERROR_MESSAGES.INVALID_JSON });
    return;
  }
  const appError = error instanceof AppError ? error : undefined;
  const statusCode = appError?.statusCode ?? HTTP_STATUS.INTERNAL_SERVER_ERROR;
  const message = appError?.message ?? ERROR_MESSAGES.INTERNAL_SERVER_ERROR;

  if (!appError) {
    logger.error("Unhandled application error", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }

  if (appError) {
    logger.warn("Operational request error", {
      statusCode,
      message: appError.message,
    });
  }

  res
    .status(statusCode)
    .json({ success: false, message, ...(appError?.details ? { errors: appError.details } : {}) });
};
