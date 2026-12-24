import type { Response } from "express";
import type { ApiSuccess } from "../types/api.types.js";

export function sendSuccess<T>(res: Response, statusCode: number, message: string, data: T): void {
  const body: ApiSuccess<T> = { success: true, message, data };
  res.status(statusCode).json(body);
}
