/**
 * Integration tests for /api/stadiums routes.
 * Each test that mutates data cleans up after itself.
 */
import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import app from "../app";

const BASE = "/api/stadiums";
const createdIds: number[] = [];

afterAll(async () => {
  for (const id of createdIds) {
    await request(app).delete(`${BASE}/${id}`);
  }
});

// ─── LIST ─────────────────────────────────────────────────────────────────────

describe("GET /api/stadiums", () => {
  it("returns 200 with an array", async () => {
    const res = await request(app).get(BASE);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("each item has required fields", async () => {
    const res = await request(app).get(BASE);
    if (res.body.length > 0) {
      const stadium = res.body[0];
      expect(stadium).toHaveProperty("id");
      expect(stadium).toHaveProperty("name");
      expect(stadium).toHaveProperty("capacity");
      expect(stadium).toHaveProperty("currentOccupancy");
      expect(stadium).toHaveProperty("status");
      expect(stadium).toHaveProperty("createdAt");
    }
  });
});

// ─── CREATE ───────────────────────────────────────────────────────────────────

describe("POST /api/stadiums", () => {
  it("creates a stadium and returns 201", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ name: "Test Arena", city: "Test City", country: "Testland", capacity: 45000 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.name).toBe("Test Arena");
    expect(res.body.capacity).toBe(45000);
    expect(res.body.status).toBe("active");
    expect(typeof res.body.id).toBe("number");
    createdIds.push(res.body.id);
  });

  it("accepts optional status field", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ name: "Inactive Arena", city: "City", country: "Country", capacity: 10000, status: "inactive" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("inactive");
    createdIds.push(res.body.id);
  });

  it("returns 400 when name is missing", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ city: "City", country: "Country", capacity: 50000 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 for zero capacity", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ name: "Bad", city: "City", country: "Country", capacity: 0 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid status enum", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ name: "Bad", city: "City", country: "Country", capacity: 1000, status: "demolished" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 415 when Content-Type is not application/json", async () => {
    const res = await request(app)
      .post(BASE)
      .set("Content-Type", "text/plain")
      .send("name=Test");
    expect(res.status).toBe(415);
    expect(res.body).toHaveProperty("error");
  });
});

// ─── GET BY ID ────────────────────────────────────────────────────────────────

describe("GET /api/stadiums/:id", () => {
  it("returns 200 with the stadium", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ name: "Detail Arena", city: "DC", country: "USA", capacity: 30000 })
      .set("Content-Type", "application/json");
    createdIds.push(create.body.id);

    const res = await request(app).get(`${BASE}/${create.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(create.body.id);
    expect(res.body.name).toBe("Detail Arena");
  });

  it("returns 404 for non-existent id", async () => {
    const res = await request(app).get(`${BASE}/999999`);
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 for non-numeric id", async () => {
    const res = await request(app).get(`${BASE}/not-a-number`);
    expect([400, 404]).toContain(res.status);
  });
});

// ─── UPDATE ───────────────────────────────────────────────────────────────────

describe("PATCH /api/stadiums/:id", () => {
  it("updates stadium fields and returns 200", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ name: "Update Me", city: "Old City", country: "Country", capacity: 25000 })
      .set("Content-Type", "application/json");
    createdIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ city: "New City", currentOccupancy: 15000 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.city).toBe("New City");
    expect(res.body.currentOccupancy).toBe(15000);
  });

  it("accepts status transition to under_maintenance", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ name: "Maintenance Target", city: "City", country: "Country", capacity: 20000 })
      .set("Content-Type", "application/json");
    createdIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ status: "under_maintenance" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("under_maintenance");
  });

  it("returns 404 for non-existent id", async () => {
    const res = await request(app)
      .patch(`${BASE}/999999`)
      .send({ city: "New City" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(404);
  });

  it("returns 400 for invalid update body", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ name: "Validate Me", city: "City", country: "Country", capacity: 20000 })
      .set("Content-Type", "application/json");
    createdIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ capacity: -100 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });
});

// ─── STADIUM GATES ────────────────────────────────────────────────────────────

describe("GET /api/stadiums/:id/gates", () => {
  it("returns 200 with array for a valid stadium", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ name: "Gates Stadium", city: "City", country: "Country", capacity: 50000 })
      .set("Content-Type", "application/json");
    createdIds.push(create.body.id);

    const res = await request(app).get(`${BASE}/${create.body.id}/gates`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("returns 404 for non-existent stadium", async () => {
    const res = await request(app).get(`${BASE}/999999/gates`);
    expect(res.status).toBe(404);
  });
});

// ─── STADIUM ALERTS ───────────────────────────────────────────────────────────

describe("GET /api/stadiums/:id/alerts", () => {
  it("returns 200 with array for a valid stadium", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ name: "Alerts Stadium", city: "City", country: "Country", capacity: 40000 })
      .set("Content-Type", "application/json");
    createdIds.push(create.body.id);

    const res = await request(app).get(`${BASE}/${create.body.id}/alerts`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("returns 404 for non-existent stadium", async () => {
    const res = await request(app).get(`${BASE}/999999/alerts`);
    expect(res.status).toBe(404);
  });
});

// ─── DELETE ───────────────────────────────────────────────────────────────────

describe("DELETE /api/stadiums/:id", () => {
  it("deletes a stadium and returns 204", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ name: "Delete Me Stadium", city: "City", country: "Country", capacity: 10000 })
      .set("Content-Type", "application/json");
    const id = create.body.id;

    const del = await request(app).delete(`${BASE}/${id}`);
    expect(del.status).toBe(204);

    // Verify it's gone
    const get = await request(app).get(`${BASE}/${id}`);
    expect(get.status).toBe(404);
  });

  it("returns 404 when deleting non-existent stadium", async () => {
    const res = await request(app).delete(`${BASE}/999999`);
    expect(res.status).toBe(404);
  });
});
