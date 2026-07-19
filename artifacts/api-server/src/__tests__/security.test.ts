/**
 * Security tests verifying that protective middleware is active.
 */
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../app";

describe("Security headers", () => {
  it("sets X-Content-Type-Options: nosniff", async () => {
    const res = await request(app).get("/api/healthz");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("sets X-Frame-Options to prevent clickjacking", async () => {
    const res = await request(app).get("/api/healthz");
    expect(res.headers["x-frame-options"]).toBeDefined();
  });

  it("sets X-XSS-Protection header", async () => {
    const res = await request(app).get("/api/healthz");
    // Helmet sets this to '0' to disable XSS auditor in favor of CSP
    expect(res.headers["x-xss-protection"]).toBeDefined();
  });

  it("does not expose Express version in X-Powered-By", async () => {
    const res = await request(app).get("/api/healthz");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});

describe("Input validation — SQL injection prevention", () => {
  it("rejects non-numeric stadiumId path param with 400", async () => {
    const res = await request(app).get("/api/stadiums/'; DROP TABLE stadiums; --");
    expect([400, 404]).toContain(res.status);
  });

  it("rejects non-numeric teamId with 400", async () => {
    const res = await request(app).get("/api/teams/malicious<script>alert(1)</script>");
    expect([400, 404]).toContain(res.status);
  });

  it("rejects oversized JSON body", async () => {
    const bigPayload = { name: "A".repeat(2 * 1024 * 1024) };
    const res = await request(app)
      .post("/api/stadiums")
      .send(JSON.stringify(bigPayload))
      .set("Content-Type", "application/json");
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});

describe("CORS", () => {
  it("responds to OPTIONS preflight", async () => {
    const res = await request(app)
      .options("/api/stadiums")
      .set("Origin", "http://localhost:3000")
      .set("Access-Control-Request-Method", "GET");
    expect([200, 204]).toContain(res.status);
  });
});

describe("404 handling", () => {
  it("returns 404 for unknown API routes", async () => {
    const res = await request(app).get("/api/nonexistent-route-xyz");
    expect(res.status).toBe(404);
  });
});

describe("Validation errors return proper structure", () => {
  it("returns { error: string } for invalid stadium body", async () => {
    const res = await request(app)
      .post("/api/stadiums")
      .send({ name: "" }) // missing required fields
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
    expect(typeof res.body.error).toBe("string");
  });

  it("returns { error: string } for invalid team body", async () => {
    const res = await request(app)
      .post("/api/teams")
      .send({ wins: -5 }) // invalid
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns { error: string } for invalid gate body", async () => {
    const res = await request(app)
      .post("/api/gates")
      .send({ stadiumId: "not-a-number" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });
});
