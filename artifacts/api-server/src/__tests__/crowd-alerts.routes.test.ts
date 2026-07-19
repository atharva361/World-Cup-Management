/**
 * Integration tests for /api/crowd-alerts routes.
 */
import { describe, it, expect, afterAll, beforeAll } from "vitest";
import request from "supertest";
import app from "../app";

const BASE = "/api/crowd-alerts";
const STADIUMS = "/api/stadiums";
let testStadiumId: number;
const createdAlertIds: number[] = [];

beforeAll(async () => {
  const res = await request(app)
    .post(STADIUMS)
    .send({ name: "Alert Test Stadium", city: "Alertville", country: "Testland", capacity: 60000 })
    .set("Content-Type", "application/json");
  testStadiumId = res.body.id;
});

afterAll(async () => {
  for (const id of createdAlertIds) {
    await request(app).delete(`${BASE}/${id}`);
  }
  if (testStadiumId) {
    await request(app).delete(`${STADIUMS}/${testStadiumId}`);
  }
});

const validAlert = () => ({
  stadiumId: testStadiumId,
  type: "overcrowding" as const,
  severity: "high" as const,
  message: "Section C at maximum capacity",
});

// ─── LIST ─────────────────────────────────────────────────────────────────────

describe("GET /api/crowd-alerts", () => {
  it("returns 200 with array", async () => {
    const res = await request(app).get(BASE);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("each alert has required fields", async () => {
    const res = await request(app).get(BASE);
    if (res.body.length > 0) {
      const a = res.body[0];
      expect(a).toHaveProperty("id");
      expect(a).toHaveProperty("stadiumId");
      expect(a).toHaveProperty("type");
      expect(a).toHaveProperty("severity");
      expect(a).toHaveProperty("message");
      expect(a).toHaveProperty("status");
      expect(a).toHaveProperty("createdAt");
    }
  });

  it("filters by status=active", async () => {
    const res = await request(app).get(`${BASE}?status=active`);
    expect(res.status).toBe(200);
    for (const a of res.body) {
      expect(a.status).toBe("active");
    }
  });

  it("filters by status=resolved", async () => {
    const res = await request(app).get(`${BASE}?status=resolved`);
    expect(res.status).toBe(200);
    for (const a of res.body) {
      expect(a.status).toBe("resolved");
    }
  });

  it("filters by severity=critical", async () => {
    const res = await request(app).get(`${BASE}?severity=critical`);
    expect(res.status).toBe(200);
    for (const a of res.body) {
      expect(a.severity).toBe("critical");
    }
  });

  it("returns 400 for invalid status filter", async () => {
    const res = await request(app).get(`${BASE}?status=pending`);
    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid severity filter", async () => {
    const res = await request(app).get(`${BASE}?severity=extreme`);
    expect(res.status).toBe(400);
  });
});

// ─── CREATE ───────────────────────────────────────────────────────────────────

describe("POST /api/crowd-alerts", () => {
  it("creates an alert and returns 201 with active status", async () => {
    const res = await request(app)
      .post(BASE)
      .send(validAlert())
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("active");
    expect(res.body.type).toBe("overcrowding");
    expect(res.body.severity).toBe("high");
    expect(res.body.resolvedAt).toBeNull();
    createdAlertIds.push(res.body.id);
  });

  it("creates a critical security alert", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validAlert(), type: "security", severity: "critical", message: "Suspicious package found" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.severity).toBe("critical");
    createdAlertIds.push(res.body.id);
  });

  it("creates alerts of all types", async () => {
    const types = ["overcrowding", "security", "emergency", "weather", "medical"] as const;
    for (const type of types) {
      const res = await request(app)
        .post(BASE)
        .send({ ...validAlert(), type, message: `Test ${type} alert` })
        .set("Content-Type", "application/json");
      expect(res.status).toBe(201);
      expect(res.body.type).toBe(type);
      createdAlertIds.push(res.body.id);
    }
  });

  it("returns 400 for missing message", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ stadiumId: testStadiumId, type: "security", severity: "low" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 400 for empty message", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validAlert(), message: "" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid severity", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validAlert(), severity: "extreme" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 415 for wrong Content-Type", async () => {
    const res = await request(app)
      .post(BASE)
      .set("Content-Type", "text/plain")
      .send("message=test");
    expect(res.status).toBe(415);
  });
});

// ─── GET BY ID ────────────────────────────────────────────────────────────────

describe("GET /api/crowd-alerts/:id", () => {
  it("returns the alert with stadiumName joined", async () => {
    const create = await request(app)
      .post(BASE)
      .send(validAlert())
      .set("Content-Type", "application/json");
    createdAlertIds.push(create.body.id);

    const res = await request(app).get(`${BASE}/${create.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(create.body.id);
    expect(res.body.stadiumName).toBe("Alert Test Stadium");
  });

  it("returns 404 for non-existent alert", async () => {
    const res = await request(app).get(`${BASE}/999999`);
    expect(res.status).toBe(404);
  });
});

// ─── UPDATE / RESOLVE ─────────────────────────────────────────────────────────

describe("PATCH /api/crowd-alerts/:id", () => {
  it("resolves an active alert and sets resolvedAt", async () => {
    const create = await request(app)
      .post(BASE)
      .send(validAlert())
      .set("Content-Type", "application/json");
    createdAlertIds.push(create.body.id);
    expect(create.body.resolvedAt).toBeNull();

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ status: "resolved" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("resolved");
    expect(res.body.resolvedAt).not.toBeNull();
  });

  it("updates alert severity", async () => {
    const create = await request(app)
      .post(BASE)
      .send(validAlert())
      .set("Content-Type", "application/json");
    createdAlertIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ severity: "critical" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.severity).toBe("critical");
  });

  it("returns 400 for invalid status", async () => {
    const create = await request(app)
      .post(BASE)
      .send(validAlert())
      .set("Content-Type", "application/json");
    createdAlertIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ status: "pending" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 404 for non-existent alert", async () => {
    const res = await request(app)
      .patch(`${BASE}/999999`)
      .send({ status: "resolved" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(404);
  });
});

// ─── DELETE ───────────────────────────────────────────────────────────────────

describe("DELETE /api/crowd-alerts/:id", () => {
  it("deletes an alert and returns 204", async () => {
    const create = await request(app)
      .post(BASE)
      .send(validAlert())
      .set("Content-Type", "application/json");
    const id = create.body.id;

    const del = await request(app).delete(`${BASE}/${id}`);
    expect(del.status).toBe(204);

    const get = await request(app).get(`${BASE}/${id}`);
    expect(get.status).toBe(404);
  });

  it("returns 404 for non-existent alert", async () => {
    const res = await request(app).delete(`${BASE}/999999`);
    expect(res.status).toBe(404);
  });
});
