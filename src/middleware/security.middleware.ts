import type { RequestHandler } from "express";

export const securityHeaders: RequestHandler = (_request, response, next): void => {
  // These baseline headers reduce common browser-side attack surface.
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
  next();
};
