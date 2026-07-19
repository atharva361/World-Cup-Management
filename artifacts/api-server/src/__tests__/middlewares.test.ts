/**
 * Unit tests for custom middleware modules.
 */
import { describe, it, expect, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import { requireJson } from "../middlewares/require-json";
import { globalErrorHandler } from "../middlewares/error-handler";
import { attachRequestId } from "../middlewares/request-id";

// ─── requireJson middleware ────────────────────────────────────────────────────

describe("requireJson middleware", () => {
  const makeReq = (method: string, contentType?: string): Request =>
    ({ method, headers: contentType ? { "content-type": contentType } : {} }) as unknown as Request;

  const makeRes = () => {
    const res = { status: vi.fn(), json: vi.fn() } as unknown as Response;
    (res.status as ReturnType<typeof vi.fn>).mockReturnValue(res);
    return res;
  };

  it("passes GET requests through without checking Content-Type", () => {
    const next = vi.fn() as NextFunction;
    const req = makeReq("GET");
    requireJson(req, makeRes(), next);
    expect(next).toHaveBeenCalledOnce();
  });

  it("passes DELETE requests through without checking Content-Type", () => {
    const next = vi.fn() as NextFunction;
    requireJson(makeReq("DELETE"), makeRes(), next);
    expect(next).toHaveBeenCalledOnce();
  });

  it("allows POST with application/json", () => {
    const next = vi.fn() as NextFunction;
    requireJson(makeReq("POST", "application/json"), makeRes(), next);
    expect(next).toHaveBeenCalledOnce();
  });

  it("allows POST with application/json; charset=utf-8", () => {
    const next = vi.fn() as NextFunction;
    requireJson(makeReq("POST", "application/json; charset=utf-8"), makeRes(), next);
    expect(next).toHaveBeenCalledOnce();
  });

  it("rejects POST with text/plain (returns 415)", () => {
    const next = vi.fn() as NextFunction;
    const res = makeRes();
    requireJson(makeReq("POST", "text/plain"), res, next);
    expect((res.status as ReturnType<typeof vi.fn>)).toHaveBeenCalledWith(415);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects PATCH with no Content-Type (returns 415)", () => {
    const next = vi.fn() as NextFunction;
    const res = makeRes();
    requireJson(makeReq("PATCH"), res, next);
    expect((res.status as ReturnType<typeof vi.fn>)).toHaveBeenCalledWith(415);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects PUT with multipart/form-data (returns 415)", () => {
    const next = vi.fn() as NextFunction;
    const res = makeRes();
    requireJson(makeReq("PUT", "multipart/form-data"), res, next);
    expect((res.status as ReturnType<typeof vi.fn>)).toHaveBeenCalledWith(415);
    expect(next).not.toHaveBeenCalled();
  });
});

// ─── attachRequestId middleware ───────────────────────────────────────────────

describe("attachRequestId middleware", () => {
  const makeRes = () => {
    const res = { setHeader: vi.fn() } as unknown as Response;
    return res;
  };

  it("generates a UUID and sets X-Request-ID header when no upstream ID", () => {
    const req = { headers: {} } as Request;
    const res = makeRes();
    const next = vi.fn() as NextFunction;
    attachRequestId(req, res, next);
    expect((res.setHeader as ReturnType<typeof vi.fn>)).toHaveBeenCalledOnce();
    const [header, value] = (res.setHeader as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(header).toBe("X-Request-ID");
    expect(typeof value).toBe("string");
    expect(value).toMatch(/^[0-9a-f-]{36}$/);
    expect(next).toHaveBeenCalledOnce();
  });

  it("forwards a valid upstream X-Request-ID", () => {
    const upstream = "upstream-id-12345";
    const req = { headers: { "x-request-id": upstream } } as unknown as Request;
    const res = makeRes();
    const next = vi.fn() as NextFunction;
    attachRequestId(req, res, next);
    expect((res.setHeader as ReturnType<typeof vi.fn>)).toHaveBeenCalledWith("X-Request-ID", upstream);
  });

  it("ignores upstream ID that exceeds 128 characters and generates a new UUID", () => {
    const longId = "a".repeat(129);
    const req = { headers: { "x-request-id": longId } } as unknown as Request;
    const res = makeRes();
    const next = vi.fn() as NextFunction;
    attachRequestId(req, res, next);
    const [, value] = (res.setHeader as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(value).not.toBe(longId);
    expect(value).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("calls next() in every case", () => {
    const next = vi.fn() as NextFunction;
    attachRequestId({ headers: {} } as Request, makeRes(), next);
    expect(next).toHaveBeenCalledOnce();
  });
});

// ─── globalErrorHandler middleware ───────────────────────────────────────────

describe("globalErrorHandler middleware", () => {
  const makeReqRes = () => {
    const req = { log: { error: vi.fn() } } as unknown as Request;
    const res = { status: vi.fn(), json: vi.fn() } as unknown as Response;
    (res.status as ReturnType<typeof vi.fn>).mockReturnValue(res);
    return { req, res };
  };

  it("returns 500 for a generic Error", () => {
    const { req, res } = makeReqRes();
    const next = vi.fn() as NextFunction;
    globalErrorHandler(new Error("Something broke"), req, res, next);
    expect((res.status as ReturnType<typeof vi.fn>)).toHaveBeenCalledWith(500);
    expect((res.json as ReturnType<typeof vi.fn>)).toHaveBeenCalledOnce();
  });

  it("uses err.status when present", () => {
    const { req, res } = makeReqRes();
    const err = Object.assign(new Error("Not found"), { status: 404 });
    globalErrorHandler(err, req, res, vi.fn() as NextFunction);
    expect((res.status as ReturnType<typeof vi.fn>)).toHaveBeenCalledWith(404);
  });

  it("uses err.statusCode as fallback", () => {
    const { req, res } = makeReqRes();
    const err = Object.assign(new Error("Bad request"), { statusCode: 400 });
    globalErrorHandler(err, req, res, vi.fn() as NextFunction);
    expect((res.status as ReturnType<typeof vi.fn>)).toHaveBeenCalledWith(400);
  });

  it("response body has { error: string }", () => {
    const { req, res } = makeReqRes();
    globalErrorHandler(new Error("Oops"), req, res, vi.fn() as NextFunction);
    const jsonArg = (res.json as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(jsonArg).toHaveProperty("error");
    expect(typeof jsonArg.error).toBe("string");
  });

  it("sanitises 5xx messages in production mode", () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    const { req, res } = makeReqRes();
    globalErrorHandler(new Error("Internal DB secret leaked"), req, res, vi.fn() as NextFunction);
    const jsonArg = (res.json as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(jsonArg.error).not.toContain("DB secret");
    process.env.NODE_ENV = prev;
  });
});
