import { type Request, type Response, type NextFunction } from "express";
import { randomUUID } from "node:crypto";

/**
 * Attaches a unique request ID to every response via the `X-Request-ID` header.
 * The ID is either forwarded from an upstream `X-Request-ID` header (if present
 * and non-empty) or generated server-side using crypto.randomUUID().
 *
 * Benefits:
 * - Enables request correlation across distributed services and logs.
 * - Avoids trusting arbitrary client-supplied IDs (length-capped to 128 chars).
 */
export function attachRequestId(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const upstream = req.headers["x-request-id"];
  const id =
    typeof upstream === "string" && upstream.length > 0 && upstream.length <= 128
      ? upstream
      : randomUUID();

  res.setHeader("X-Request-ID", id);
  next();
}
