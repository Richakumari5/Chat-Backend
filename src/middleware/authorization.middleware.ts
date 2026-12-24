import type { NextFunction, Request, RequestHandler, Response } from "express";

import { HTTP_STATUS } from "../constants/http-status.constants.js";
import { ERROR_MESSAGES } from "../constants/messages.constants.js";
import { UserRepository } from "../repositories/user.repository.js";
import { logger } from "../utils/logger.js";

const userRepository = new UserRepository();

function forbidden(response: Response): void {
  logger.warn("Authorization rejected");
  response.status(HTTP_STATUS.FORBIDDEN).json({
    success: false,
    message: ERROR_MESSAGES.UNAUTHORIZED,
  });
}

async function resolveAuthenticatedUserId(request: Request): Promise<number | null> {
  if (request.authUserId) {
    return request.authUserId;
  }

  if (request.authFirebaseUid) {
    // Firebase UID is an external identity; application services use the internal numeric user ID.
    return userRepository.findIdByFirebaseUid(request.authFirebaseUid);
  }

  return null;
}

export const authorizeAuthenticatedUser: RequestHandler = async (
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> => {
  const authenticatedUserId = await resolveAuthenticatedUserId(request);

  if (!authenticatedUserId) {
    forbidden(response);
    return;
  }

  request.authUserId = authenticatedUserId;
  next();
};

export const authorizeRequestUser: RequestHandler = async (
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> => {
  // Route-level identity checks prevent one user from acting as another user.
  const authenticatedUserId = await resolveAuthenticatedUserId(request);
  const requestedUserId = Number(
    request.body?.userId ??
      request.body?.senderId ??
      request.query?.userId ??
      request.params?.userId,
  );

  if (!authenticatedUserId || authenticatedUserId !== requestedUserId) {
    forbidden(response);
    return;
  }

  request.authUserId = authenticatedUserId;
  next();
};

export const authorizeChatCreation: RequestHandler = async (
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> => {
  const authenticatedUserId = await resolveAuthenticatedUserId(request);
  const userAId = Number(request.body?.userAId);
  const userBId = Number(request.body?.userBId);

  if (
    !authenticatedUserId ||
    (authenticatedUserId !== userAId && authenticatedUserId !== userBId)
  ) {
    forbidden(response);
    return;
  }

  request.authUserId = authenticatedUserId;
  next();
};
