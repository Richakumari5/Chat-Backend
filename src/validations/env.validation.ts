import { z } from "zod";
import { APP_CONSTANTS } from "../constants/app.constants.js";

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

    PORT: z.coerce.number().int().min(1).max(65535).default(APP_CONSTANTS.DEFAULT_PORT),

    HOST: z.string().trim().min(1).default(APP_CONSTANTS.DEFAULT_HOST),
    DATABASE_URL: z.string().trim().min(1).optional(),
    DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
    FIREBASE_PROJECT_ID: z.string().trim().min(1).optional(),
    FIRESTORE_EMULATOR_HOST: z.string().trim().min(1).optional(),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
    CORS_ORIGIN: z.string().trim().optional(),
    RATE_LIMIT_WINDOW_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(APP_CONSTANTS.DEFAULT_RATE_LIMIT_WINDOW_MS),
    RATE_LIMIT_MAX_REQUESTS: z.coerce
      .number()
      .int()
      .positive()
      .default(APP_CONSTANTS.DEFAULT_RATE_LIMIT_MAX_REQUESTS),
  })
  .superRefine((config, context) => {
    if (config.NODE_ENV === "production" && !config.DATABASE_URL) {
      context.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "DATABASE_URL is required in production",
      });
    }

    if (config.NODE_ENV === "production" && !config.FIREBASE_PROJECT_ID) {
      context.addIssue({
        code: "custom",
        path: ["FIREBASE_PROJECT_ID"],
        message: "FIREBASE_PROJECT_ID is required in production",
      });
    }
  });

export type EnvConfig = z.infer<typeof envSchema>;
