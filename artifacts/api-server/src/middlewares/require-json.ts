import { type Request, type Response, type NextFunction } from "express";

/**
 * Middleware that enforces `Content-Type: application/json` on state-changing
 * requests (POST / PATCH / PUT).
 *
 * Requests with an incorrect or missing Content-Type are rejected with 415
 * before they reach route handlers, preventing malformed-body attacks and
 * accidental multipart/form-data submissions being silently ignored.
 */
export function requireJson(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const methods = ["POST", "PATCH", "PUT"];
  if (methods.includes(req.method)) {
    const contentType = req.headers["content-type"] ?? "";
    if (!contentType.includes("application/json")) {
      res.status(415).json({
        error: "Content-Type must be application/json for this request",
      });
      return;
    }
  }
  next();
}
