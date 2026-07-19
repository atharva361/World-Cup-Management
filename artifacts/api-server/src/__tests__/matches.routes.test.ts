/**
 * Integration tests for /api/matches routes.
 */
import { describe, it, expect, afterAll, beforeAll } from "vitest";
import request from "supertest";
import app from "../app";

const BASE = "/api/matches";
const TEAMS = "/api/teams";
const STADIUMS = "/api/stadiums";

let teamAId: number;
let teamBId: number;
let stadiumId: number;
const createdMatchIds: number[] = [];

const teamA = { name: "Match Test Team A", country: "Testland", countryCode: "MA", groupName: "Group Z" };
const teamB = { name: "Match Test Team B", country: "Testland", countryCode: "MB", groupName: "Group Z" };

beforeAll(async () => {
  const [a, b, s] = await Promise.all([
    request(app).post(TEAMS).send(teamA).set("Content-Type", "application/json"),
    request(app).post(TEAMS).send(teamB).set("Content-Type", "application/json"),
    request(app).post(STADIUMS).send({ name: "Match Test Stadium", city: "City", country: "Country", capacity: 50000 }).set("Content-Type", "application/json"),
  ]);
  teamAId = a.body.id;
  teamBId = b.body.id;
  stadiumId = s.body.id;
});

afterAll(async () => {
  for (const id of createdMatchIds) {
    await request(app).delete(`${BASE}/${id}`);
  }
  await Promise.all([
    request(app).delete(`${TEAMS}/${teamAId}`),
    request(app).delete(`${TEAMS}/${teamBId}`),
    request(app).delete(`${STADIUMS}/${stadiumId}`),
  ]);
});

const validMatch = () => ({
  homeTeamId: teamAId,
  awayTeamId: teamBId,
  stadiumId,
  scheduledAt: "2026-07-01T15:00:00Z",
  stage: "group",
  groupName: "Group Z",
});

// ─── LIST ─────────────────────────────────────────────────────────────────────

describe("GET /api/matches", () => {
  it("returns 200 with array", async () => {
    const res = await request(app).get(BASE);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("each match has required fields", async () => {
    const res = await request(app).get(BASE);
    if (res.body.length > 0) {
      const m = res.body[0];
      expect(m).toHaveProperty("id");
      expect(m).toHaveProperty("homeTeamId");
      expect(m).toHaveProperty("awayTeamId");
      expect(m).toHaveProperty("status");
      expect(m).toHaveProperty("stage");
      expect(m).toHaveProperty("scheduledAt");
    }
  });

  it("filters by status=live", async () => {
    const res = await request(app).get(`${BASE}?status=live`);
    expect(res.status).toBe(200);
    for (const m of res.body) {
      expect(m.status).toBe("live");
    }
  });

  it("filters by status=scheduled", async () => {
    const res = await request(app).get(`${BASE}?status=scheduled`);
    expect(res.status).toBe(200);
    for (const m of res.body) {
      expect(m.status).toBe("scheduled");
    }
  });

  it("filters by status=completed", async () => {
    const res = await request(app).get(`${BASE}?status=completed`);
    expect(res.status).toBe(200);
    for (const m of res.body) {
      expect(m.status).toBe("completed");
    }
  });

  it("returns 400 for invalid status filter", async () => {
    const res = await request(app).get(`${BASE}?status=ongoing`);
    expect(res.status).toBe(400);
  });
});

// ─── LIVE MATCHES ─────────────────────────────────────────────────────────────

describe("GET /api/matches/live", () => {
  it("returns 200 with array", async () => {
    const res = await request(app).get(`${BASE}/live`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("all returned matches have status=live", async () => {
    const res = await request(app).get(`${BASE}/live`);
    for (const m of res.body) {
      expect(m.status).toBe("live");
    }
  });

  it("seeded live matches are returned", async () => {
    const res = await request(app).get(`${BASE}/live`);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
  });
});

// ─── CREATE ───────────────────────────────────────────────────────────────────

describe("POST /api/matches", () => {
  it("creates a scheduled match and returns 201", async () => {
    const res = await request(app)
      .post(BASE)
      .send(validMatch())
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.homeTeamId).toBe(teamAId);
    expect(res.body.awayTeamId).toBe(teamBId);
    expect(res.body.status).toBe("scheduled");
    expect(res.body.homeTeamName).toBe("Match Test Team A");
    expect(res.body.awayTeamName).toBe("Match Test Team B");
    createdMatchIds.push(res.body.id);
  });

  it("creates a completed match with scores", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validMatch(), status: "completed", homeScore: 2, awayScore: 1 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.homeScore).toBe(2);
    expect(res.body.awayScore).toBe(1);
    createdMatchIds.push(res.body.id);
  });

  it("creates matches for all stages", async () => {
    const stages = ["group", "round_of_16", "quarterfinal", "semifinal", "final"] as const;
    for (const stage of stages) {
      const res = await request(app)
        .post(BASE)
        .send({ ...validMatch(), stage })
        .set("Content-Type", "application/json");
      expect(res.status).toBe(201);
      expect(res.body.stage).toBe(stage);
      createdMatchIds.push(res.body.id);
    }
  });

  it("returns 400 for missing required fields", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ homeTeamId: teamAId })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid stage", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validMatch(), stage: "super_final" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 400 for negative scores", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ ...validMatch(), homeScore: -1 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("returns 415 for wrong Content-Type", async () => {
    const res = await request(app)
      .post(BASE)
      .set("Content-Type", "text/plain")
      .send("homeTeamId=1");
    expect(res.status).toBe(415);
  });
});

// ─── GET BY ID ────────────────────────────────────────────────────────────────

describe("GET /api/matches/:id", () => {
  it("returns match with enriched team names", async () => {
    const create = await request(app)
      .post(BASE)
      .send(validMatch())
      .set("Content-Type", "application/json");
    createdMatchIds.push(create.body.id);

    const res = await request(app).get(`${BASE}/${create.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.homeTeamName).toBe("Match Test Team A");
    expect(res.body.stadiumName).toBe("Match Test Stadium");
  });

  it("returns 404 for non-existent match", async () => {
    const res = await request(app).get(`${BASE}/999999`);
    expect(res.status).toBe(404);
  });
});

// ─── UPDATE ───────────────────────────────────────────────────────────────────

describe("PATCH /api/matches/:id", () => {
  it("transitions match to live with initial scores", async () => {
    const create = await request(app)
      .post(BASE)
      .send(validMatch())
      .set("Content-Type", "application/json");
    createdMatchIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ status: "live", homeScore: 0, awayScore: 0 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("live");
    expect(res.body.homeScore).toBe(0);
  });

  it("updates scores mid-match", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validMatch(), status: "live", homeScore: 0, awayScore: 0 })
      .set("Content-Type", "application/json");
    createdMatchIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ homeScore: 2, awayScore: 1 })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.homeScore).toBe(2);
  });

  it("completes a match", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validMatch(), status: "live", homeScore: 1, awayScore: 1 })
      .set("Content-Type", "application/json");
    createdMatchIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ status: "completed" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("completed");
  });

  it("nullifies scores on cancel", async () => {
    const create = await request(app)
      .post(BASE)
      .send({ ...validMatch(), homeScore: 1, awayScore: 0 })
      .set("Content-Type", "application/json");
    createdMatchIds.push(create.body.id);

    const res = await request(app)
      .patch(`${BASE}/${create.body.id}`)
      .send({ status: "cancelled", homeScore: null, awayScore: null })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.homeScore).toBeNull();
  });

  it("returns 404 for non-existent match", async () => {
    const res = await request(app)
      .patch(`${BASE}/999999`)
      .send({ status: "live" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(404);
  });
});

// ─── DELETE ───────────────────────────────────────────────────────────────────

describe("DELETE /api/matches/:id", () => {
  it("deletes a match and returns 204", async () => {
    const create = await request(app)
      .post(BASE)
      .send(validMatch())
      .set("Content-Type", "application/json");
    const id = create.body.id;

    const del = await request(app).delete(`${BASE}/${id}`);
    expect(del.status).toBe(204);

    const get = await request(app).get(`${BASE}/${id}`);
    expect(get.status).toBe(404);
  });

  it("returns 404 for non-existent match", async () => {
    const res = await request(app).delete(`${BASE}/999999`);
    expect(res.status).toBe(404);
  });
});
