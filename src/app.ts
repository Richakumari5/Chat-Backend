import express, { type Application, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { ROUTES } from "./constants/routes.constants.js";
import { APP_CONSTANTS } from "./constants/app.constants.js";
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from "./constants/messages.constants.js";
import { chatRouter, userRouter } from "./routes/chat.routes.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";
import { requestLogger } from "./middleware/request-logger.middleware.js";
import { securityHeaders } from "./middleware/security.middleware.js";
import { pool } from "./database/pool.js";
import { getFirestoreDb } from "./config/firebase.config.js";
import { env } from "./config/env.config.js";
import { HTTP_STATUS } from "./constants/http-status.constants.js";
import { openApiDocument } from "./config/openapi.config.js";

const app: Application = express();

const apiRateLimiter = rateLimit({
  // This protects the API from accidental abuse; distributed deployments should use a shared store.
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later",
  },
});

// Middleware
app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN ? env.CORS_ORIGIN.split(",") : env.NODE_ENV === "development",
  }),
);
app.use(apiRateLimiter);
app.use(securityHeaders);
app.use(requestLogger);
app.use(express.json({ limit: APP_CONSTANTS.JSON_BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: APP_CONSTANTS.JSON_BODY_LIMIT }));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

// Health check endpoint
app.get(ROUTES.HEALTH, (_req: Request, res: Response): void => {
  res.status(HTTP_STATUS.OK).json({
    success: true,
    message: SUCCESS_MESSAGES.HEALTH_CHECK,
    timestamp: new Date().toISOString(),
  });
});

app.get(ROUTES.READY, async (_req: Request, res: Response): Promise<void> => {
  try {
    await pool.query("SELECT 1");
    getFirestoreDb();

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: SUCCESS_MESSAGES.READY_CHECK,
      data: { database: "ready", firestore: "initialized" },
    });
  } catch {
    res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
      success: false,
      message: ERROR_MESSAGES.DEPENDENCIES_UNAVAILABLE,
    });
  }
});

app.use(ROUTES.CHAT.BASE, chatRouter);
app.use(ROUTES.USER.BASE, userRouter);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
