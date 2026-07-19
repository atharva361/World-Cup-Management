/**
 * Integration tests for /api/dashboard/summary route.
 */
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../app";

describe("GET /api/dashboard/summary", () => {
  it("returns 200 with the summary object", async () => {
    const res = await request(app).get("/api/dashboard/summary");
    expect(res.status).toBe(200);
    expect(typeof res.body).toBe("object");
    expect(res.body).not.toBeNull();
  });

  it("summary has all required numeric fields", async () => {
    const res = await request(app).get("/api/dashboard/summary");
    const s = res.body;

    const requiredFields = [
      "totalTeams",
      "totalMatches",
      "matchesLive",
      "matchesCompleted",
      "matchesScheduled",
      "totalStadiums",
      "activeAlerts",
      "criticalAlerts",
      "totalCapacity",
      "currentOccupancy",
      "openGates",
      "closedGates",
    ];

    for (const field of requiredFields) {
      expect(s).toHaveProperty(field);
      expect(typeof s[field]).toBe("number");
    }
  });

  it("matchesLive + matchesCompleted + matchesScheduled does not exceed totalMatches", async () => {
    const res = await request(app).get("/api/dashboard/summary");
    const { totalMatches, matchesLive, matchesCompleted, matchesScheduled } = res.body;
    // Cancelled matches account for any difference
    expect(matchesLive + matchesCompleted + matchesScheduled).toBeLessThanOrEqual(totalMatches);
  });

  it("all counts are non-negative", async () => {
    const res = await request(app).get("/api/dashboard/summary");
    for (const [key, val] of Object.entries(res.body)) {
      expect(val, `${key} should be non-negative`).toBeGreaterThanOrEqual(0);
    }
  });

  it("seeded data is reflected in totals", async () => {
    const res = await request(app).get("/api/dashboard/summary");
    // We seeded 16 teams, 6 stadiums — check they show up
    expect(res.body.totalTeams).toBeGreaterThanOrEqual(16);
    expect(res.body.totalStadiums).toBeGreaterThanOrEqual(6);
    expect(res.body.totalMatches).toBeGreaterThanOrEqual(14);
  });

  it("returns JSON content-type", async () => {
    const res = await request(app).get("/api/dashboard/summary");
    expect(res.headers["content-type"]).toMatch(/application\/json/);
  });
});
