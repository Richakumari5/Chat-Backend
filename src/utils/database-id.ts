import { HTTP_STATUS } from "../constants/http-status.constants.js";
import { ERROR_MESSAGES } from "../constants/messages.constants.js";
import { AppError } from "./app-error.js";

export function parseDatabaseId(value: string | number): number {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id < 1) {
    throw new AppError(HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_SERVER_ERROR);
  }

  return id;
}
