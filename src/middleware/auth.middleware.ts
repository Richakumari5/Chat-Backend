import type { NextFunction, Request, RequestHandler, Response } from "express";

import { getFirebaseAuth } from "../config/firebase.config.js";
import { env } from "../config/env.config.js";
import { HTTP_STATUS } from "../constants/http-status.constants.js";
import { ERROR_MESSAGES } from "../constants/messages.constants.js";
import { logger } from "../utils/logger.js";

function unauthorized(response: Response): void {
  logger.warn("Authentication rejected");
  response.status(HTTP_STATUS.UNAUTHORIZED).json({
    success: false,
    message: ERROR_MESSAGES.UNAUTHORIZED,
  });
}

function getDevelopmentUserId(request: Request): number | undefined {
  const value =
    request.header("x-development-user-id") ??
    request.body?.userId ??
    request.body?.senderId ??
    request.body?.userAId ??
    request.query?.userId ??
    request.params?.userId;
  const userId = Number(value);

  return Number.isInteger(userId) && userId > 0 ? userId : undefined;
}

export const authenticate: RequestHandler = async (
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> => {
  // Authentication establishes the caller identity; authorization is handled separately.
  const authorization = request.header("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    if (env.NODE_ENV === "development" || env.NODE_ENV === "test") {
      // This fallback keeps local evaluation simple and is disabled in production.
      const userId = getDevelopmentUserId(request);

      if (userId) {
        request.authUserId = userId;
        request.authProvider = "development";
        logger.debug("Development identity authenticated", { userId });
        next();
        return;
      }
    }

    unauthorized(response);
    return;
  }

  try {
    // Firebase Admin validates signature, issuer, audience, expiry, and token structure.
    const token = authorization.slice("Bearer ".length).trim();
    const decodedToken = await getFirebaseAuth().verifyIdToken(token);
    request.authFirebaseUid = decodedToken.uid;
    request.authProvider = "firebase";
    next();
  } catch {
    logger.warn("Firebase token verification failed");
    unauthorized(response);
  }
};
