import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { globalErrorHandler } from "./middlewares/error-handler";
import { requireJson } from "./middlewares/require-json";
import { attachRequestId } from "./middlewares/request-id";

const app: Express = express();

// ── Request ID ────────────────────────────────────────────────────────────────
// Attaches X-Request-ID to every response for log correlation.
app.use(attachRequestId);

// ── Security headers (Helmet) ─────────────────────────────────────────────────
// Sets X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, HSTS, and
// more. CSP is disabled for the API (JSON-only, no HTML served).
app.use(
  helmet({
    contentSecurityPolicy: false, // API server — no HTML; no CSP needed
    crossOriginEmbedderPolicy: false,
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  }),
);

// ── Rate limiting ─────────────────────────────────────────────────────────────
// Global limiter: 500 requests per 15 minutes per IP.
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please try again later." },
});
// Tighter limiter for mutation routes.
const mutationLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many write requests, please slow down." },
});
app.use(globalLimiter);
app.use(/\/(stadiums|teams|matches|gates|crowd-alerts)/, mutationLimiter);

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((s) => s.trim())
  : ["*"];

app.use(
  cors({
    origin: allowedOrigins.includes("*") ? "*" : allowedOrigins,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Request-ID"],
    exposedHeaders: ["X-Request-ID"],
    credentials: false,
  }),
);

// ── Structured logging ────────────────────────────────────────────────────────
app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          // Strip query string to prevent sensitive parameters from leaking into logs.
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

// ── Body parsing ──────────────────────────────────────────────────────────────
// 1 MB hard cap prevents large-payload denial-of-service attacks.
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// ── Content-Type enforcement ──────────────────────────────────────────────────
// Ensures POST/PATCH bodies declare application/json before reaching handlers.
app.use(requireJson);

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api", router);

// ── 404 catch-all for unknown API paths ──────────────────────────────────────
app.use("/api/{*splat}", (_req, res): void => {
  res.status(404).json({ error: "Not found" });
});

// ── Global error handler ──────────────────────────────────────────────────────
// Must be LAST. Catches any error thrown/forwarded by route handlers.
// Sanitises stack traces — never exposes internals to clients.
app.use(globalErrorHandler);

export default app;
