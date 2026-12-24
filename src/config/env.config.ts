import "dotenv/config";
import { envSchema, type EnvConfig } from "../validations/env.validation.js";

const validatedEnv = envSchema.safeParse(process.env);

if (!validatedEnv.success) {
  console.error(
    "Invalid environment configuration:",
    validatedEnv.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  );

  process.exit(1);
}

export const env: Readonly<EnvConfig> = Object.freeze(validatedEnv.data);
