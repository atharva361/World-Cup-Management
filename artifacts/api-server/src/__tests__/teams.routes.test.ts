/**
 * Integration tests for /api/teams and /api/teams/standings routes.
 */
import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import app from "../app";

const BASE = "/api/teams";
const createdIds: number[] = [];

afterAll(async () => {
  for (const id of createdIds) {
    await request(app).delete(`${BASE}/${id}`);
  }
});

const validTeam = {
  name: "Test FC",
  country: "Testland",
  countryCode: "TS",
  groupName: "Group Z",
};

// ─── LIST ─────────────────────────────────────────────────────────────────────

describe("GET /api/teams", () => {
  it("returns 200 with array", async () => {
    const res = await request(app).get(BASE);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("each item has required fields", async () => {
    const res = await request(app).get(BASE);
    if (res.body.length > 0) {
      const t = res.body[0];
      expect(t).toHaveProperty("id");
      expect(t).toHaveProperty("name");
      expect(t).toHaveProperty("countryCode");
      expect(t).toHaveProperty("groupName");
      expect(t).toHaveProperty("points");
    }
  });
});

// ─── STANDINGS ────────────────────────────────────────────────────────────────

describe("GET /api/teams/standings", () => {
  it("returns 200 with array of group objects", async () => {
    const res = await request(app).get(`${BASE}/standings`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("each group has groupName and teams array", async () => {
    const res = await request(app).get(`${BASE}/standings`);
    if (res.body.length > 0) {
      const group = res.body[0];
      expect(group).toHaveProperty("groupName");
      expect(Array.isArray(group.teams)).toBe(true);
    }
  });

  it("teams within a group are sorted by points descending", async () => {
    const res = await request(app).get(`${BASE}/standings`);
    for (const group of res.body) {
      const points: number[] = group.teams.map((t: { points: number }) => t.points);
      for (let i = 1; i < points.length; i++) {
        expect(points[i - 1]).toBeGreaterThanOrEqual(points[i]);
      }
    }
  });
});

// ─── CREATE ───────────────────────────────────────────────────────────────────

describe("POST /api/teams", () => {
  it("creates a team and returns 201", async () => {
    const res = await request(app)
      .post(BASE)
      .send(validTeam)
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.name).toBe("Test FC");
    expect(res.body.countryCode).toBe("TS");
    expect(res.body.points).toBe(0);
    createdIds.push(res.body.id);
  });

  it("creates a team with stats", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validTeam, name: "Stats FC", wins: 2, draws: 1, losses: 0, goalsFor: 5, goalsAgainst: 2, points: 7 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.wins).toBe(2);
    expect(res.body.points).toBe(7);
    createdIds.push(res.body.id);
  });

  it("returns 400 when name is missing", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ country: "Testland", countryCode: "TS", groupName: "Group Z" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 400 for countryCode too short", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validTeam, countryCode: "X" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 400 for countryCode too long", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validTeam, countryCode: "XXXX" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 400 for negative wins", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validTeam, wins: -1 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 415 for wrong Content-Type", async () => {
    const res = await request(app)
      .post(BASE)
      .set("Content-Type", "text/plain")
      .send("name=X");
    expect(res.status).toBe(415);
  });
});

// ─── GET BY ID ────────────────────────────────────────────────────────────────

describe("GET /api/teams/:id", () => {
  it("returns the created team", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validTeam, name: "Fetch FC" })
      .set("Content-Type", "application/json");
    createdIds.push(create.body.id);

    const res = await request(app).get(`${BASE}/${create.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Fetch FC");
  });

  it("returns 404 for non-existent id", async () => {
    const res = await request(app).get(`${BASE}/999999`);
    expect(res.status).toBe(404);
  });
});

// ─── UPDATE ───────────────────────────────────────────────────────────────────

describe("PATCH /api/teams/:id", () => {
  it("updates team stats and returns 200", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validTeam, name: "Patch FC" })
      .set("Content-Type", "application/json");
    createdIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ wins: 3, points: 9, goalsFor: 8 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.wins).toBe(3);
    expect(res.body.points).toBe(9);
  });

  it("returns 404 for non-existent id", async () => {
    const res = await request(app)
      .patch(`${BASE}/999999`)
      .send({ wins: 1 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(404);
  });

  it("returns 400 for invalid update (negative points)", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validTeam, name: "Invalid Patch FC" })
      .set("Content-Type", "application/json");
    createdIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ points: -3 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });
});

// ─── DELETE ───────────────────────────────────────────────────────────────────

describe("DELETE /api/teams/:id", () => {
  it("deletes a team and returns 204", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validTeam, name: "Delete FC" })
      .set("Content-Type", "application/json");
    const id = create.body.id;

    const del = await request(app).delete(`${BASE}/${id}`);
    expect(del.status).toBe(204);

    const get = await request(app).get(`${BASE}/${id}`);
    expect(get.status).toBe(404);
  });

  it("returns 404 for non-existent id", async () => {
    const res = await request(app).delete(`${BASE}/999999`);
    expect(res.status).toBe(404);
  });
});
