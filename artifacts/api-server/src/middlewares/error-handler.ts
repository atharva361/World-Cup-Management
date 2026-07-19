import { type Request, type Response, type NextFunction } from "express";

/**
 * Global error handler middleware.
 * Must be registered as the LAST middleware in the Express chain.
 *
 * Security contract:
 * - Never exposes raw stack traces to clients in any environment.
 * - Logs the full error server-side via req.log (structured, pino).
 * - Returns a sanitised { error: string } body with an appropriate HTTP status.
 */
export function globalErrorHandler(
  err: Error & { status?: number; statusCode?: number },
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  const status = err.status ?? err.statusCode ?? 500;

  req.log.error(
    { err: { name: err.name, message: err.message }, status },
    "Unhandled request error",
  );

  // Sanitise: never send the raw message for 5xx in production
  const message =
    status >= 500 && process.env.NODE_ENV === "production"
      ? "An unexpected error occurred"
      : err.message ?? "Unknown error";

  res.status(status).json({ error: message });
}
