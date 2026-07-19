/**
 * Integration tests for /api/gates routes.
 */
import { describe, it, expect, afterAll, beforeAll } from "vitest";
import request from "supertest";
import app from "../app";

const BASE = "/api/gates";
const STADIUMS = "/api/stadiums";
let testStadiumId: number;
const createdGateIds: number[] = [];

beforeAll(async () => {
  const res = await request(app)
    .post(STADIUMS)
    .send({ name: "Gate Test Stadium", city: "Gateville", country: "Testland", capacity: 50000 })
    .set("Content-Type", "application/json");
  testStadiumId = res.body.id;
});

afterAll(async () => {
  for (const id of createdGateIds) {
    await request(app).delete(`${BASE}/${id}`);
  }
  if (testStadiumId) {
    await request(app).delete(`${STADIUMS}/${testStadiumId}`);
  }
});

const validGate = () => ({
  stadiumId: testStadiumId,
  gateLabel: "Gate Test-A",
  type: "entry" as const,
  capacity: 500,
});

// ─── LIST ─────────────────────────────────────────────────────────────────────

describe("GET /api/gates", () => {
  it("returns 200 with array", async () => {
    const res = await request(app).get(BASE);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("each gate has required fields", async () => {
    const res = await request(app).get(BASE);
    if (res.body.length > 0) {
      const g = res.body[0];
      expect(g).toHaveProperty("id");
      expect(g).toHaveProperty("stadiumId");
      expect(g).toHaveProperty("gateLabel");
      expect(g).toHaveProperty("type");
      expect(g).toHaveProperty("status");
      expect(g).toHaveProperty("capacity");
      expect(g).toHaveProperty("currentFlow");
    }
  });
});

// ─── CREATE ───────────────────────────────────────────────────────────────────

describe("POST /api/gates", () => {
  it("creates an entry gate and returns 201", async () => {
    const res = await request(app)
      .post(BASE)
      .send(validGate())
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.gateLabel).toBe("Gate Test-A");
    expect(res.body.type).toBe("entry");
    expect(res.body.status).toBe("open");
    expect(res.body.currentFlow).toBe(0);
    createdGateIds.push(res.body.id);
  });

  it("creates an exit gate", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validGate(), gateLabel: "Exit Gate", type: "exit" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.type).toBe("exit");
    createdGateIds.push(res.body.id);
  });

  it("creates a both-type gate with restricted status", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validGate(), gateLabel: "VIP Gate", type: "both", status: "restricted" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("restricted");
    createdGateIds.push(res.body.id);
  });

  it("returns 400 for zero capacity", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validGate(), capacity: 0 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid type", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validGate(), type: "turnstile" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 400 for missing required fields", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ stadiumId: testStadiumId })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 415 for wrong Content-Type", async () => {
    const res = await request(app)
      .post(BASE)
      .set("Content-Type", "application/x-www-form-urlencoded")
      .send("gateLabel=A");
    expect(res.status).toBe(415);
  });
});

// ─── GET BY ID ────────────────────────────────────────────────────────────────

describe("GET /api/gates/:id", () => {
  it("returns the gate", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validGate(), gateLabel: "Fetch Gate" })
      .set("Content-Type", "application/json");
    createdGateIds.push(create.body.id);

    const res = await request(app).get(`${BASE}/${create.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.gateLabel).toBe("Fetch Gate");
  });

  it("returns 404 for non-existent gate", async () => {
    const res = await request(app).get(`${BASE}/999999`);
    expect(res.status).toBe(404);
  });
});

// ─── UPDATE ───────────────────────────────────────────────────────────────────

describe("PATCH /api/gates/:id", () => {
  it("updates gate status to closed", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validGate(), gateLabel: "Closeable Gate" })
      .set("Content-Type", "application/json");
    createdGateIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ status: "closed" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("closed");
  });

  it("updates flow counter", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validGate(), gateLabel: "Flow Gate" })
      .set("Content-Type", "application/json");
    createdGateIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ currentFlow: 350 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.currentFlow).toBe(350);
  });

  it("returns 400 for negative flow", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validGate(), gateLabel: "Bad Flow Gate" })
      .set("Content-Type", "application/json");
    createdGateIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ currentFlow: -1 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 404 for non-existent gate", async () => {
    const res = await request(app)
      .patch(`${BASE}/999999`)
      .send({ status: "open" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(404);
  });
});

// ─── DELETE ───────────────────────────────────────────────────────────────────

describe("DELETE /api/gates/:id", () => {
  it("deletes a gate and returns 204", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validGate(), gateLabel: "Delete Gate" })
      .set("Content-Type", "application/json");
    const id = create.body.id;

    const del = await request(app).delete(`${BASE}/${id}`);
    expect(del.status).toBe(204);

    const get = await request(app).get(`${BASE}/${id}`);
    expect(get.status).toBe(404);
  });

  it("returns 404 for non-existent gate", async () => {
    const res = await request(app).delete(`${BASE}/999999`);
    expect(res.status).toBe(404);
  });
});
