/**
 * Unit tests for Zod validation schemas used in route handlers.
 * These tests verify input validation without requiring a live database.
 */
import { describe, it, expect } from "vitest";
import {
  CreateStadiumBody,
  UpdateStadiumBody,
  CreateTeamBody,
  UpdateTeamBody,
  CreateMatchBody,
  UpdateMatchBody,
  CreateGateBody,
  UpdateGateBody,
  CreateCrowdAlertBody,
  UpdateCrowdAlertBody,
  ListMatchesQueryParams,
  ListCrowdAlertsQueryParams,
} from "@workspace/api-zod";

// ─── Stadium validation ───────────────────────────────────────────────────────

describe("CreateStadiumBody", () => {
  it("accepts valid stadium input", () => {
    const result = CreateStadiumBody.safeParse({
      name: "Lusail Stadium",
      city: "Lusail",
      country: "Qatar",
      capacity: 89000,
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing required fields", () => {
    const result = CreateStadiumBody.safeParse({ name: "Test" });
    expect(result.success).toBe(false);
  });

  it("rejects negative capacity", () => {
    const result = CreateStadiumBody.safeParse({
      name: "Test",
      city: "City",
      country: "Country",
      capacity: -1,
    });
    expect(result.success).toBe(false);
  });

  it("accepts optional status values", () => {
    const statuses = ["active", "inactive", "under_maintenance"] as const;
    for (const status of statuses) {
      const result = CreateStadiumBody.safeParse({
        name: "Stadium",
        city: "City",
        country: "Country",
        capacity: 50000,
        status,
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects invalid status", () => {
    const result = CreateStadiumBody.safeParse({
      name: "Stadium",
      city: "City",
      country: "Country",
      capacity: 50000,
      status: "unknown_status",
    });
    expect(result.success).toBe(false);
  });
});

describe("UpdateStadiumBody", () => {
  it("accepts partial updates", () => {
    const result = UpdateStadiumBody.safeParse({ currentOccupancy: 45000 });
    expect(result.success).toBe(true);
  });

  it("accepts empty update body", () => {
    const result = UpdateStadiumBody.safeParse({});
    expect(result.success).toBe(true);
  });

  it("rejects currentOccupancy below zero", () => {
    const result = UpdateStadiumBody.safeParse({ currentOccupancy: -10 });
    expect(result.success).toBe(false);
  });
});

// ─── Team validation ──────────────────────────────────────────────────────────

describe("CreateTeamBody", () => {
  it("accepts valid team input", () => {
    const result = CreateTeamBody.safeParse({
      name: "Brazil",
      country: "Brazil",
      countryCode: "BR",
      groupName: "Group G",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty name", () => {
    const result = CreateTeamBody.safeParse({
      name: "",
      country: "Brazil",
      countryCode: "BR",
      groupName: "Group G",
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative wins", () => {
    const result = CreateTeamBody.safeParse({
      name: "Brazil",
      country: "Brazil",
      countryCode: "BR",
      groupName: "Group G",
      wins: -1,
    });
    expect(result.success).toBe(false);
  });

  it("rejects countryCode shorter than 2 chars", () => {
    const result = CreateTeamBody.safeParse({
      name: "Brazil",
      country: "Brazil",
      countryCode: "B",
      groupName: "Group G",
    });
    expect(result.success).toBe(false);
  });

  it("rejects countryCode longer than 3 chars", () => {
    const result = CreateTeamBody.safeParse({
      name: "Brazil",
      country: "Brazil",
      countryCode: "BRAZ",
      groupName: "Group G",
    });
    expect(result.success).toBe(false);
  });
});

// ─── Match validation ─────────────────────────────────────────────────────────

describe("CreateMatchBody", () => {
  it("accepts valid match input", () => {
    const result = CreateMatchBody.safeParse({
      homeTeamId: 1,
      awayTeamId: 2,
      stadiumId: 1,
      scheduledAt: "2026-06-11T15:00:00Z",
      stage: "group",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing required fields", () => {
    const result = CreateMatchBody.safeParse({ homeTeamId: 1 });
    expect(result.success).toBe(false);
  });

  it("accepts all valid stage values", () => {
    const stages = ["group", "round_of_16", "quarterfinal", "semifinal", "final"] as const;
    for (const stage of stages) {
      const result = CreateMatchBody.safeParse({
        homeTeamId: 1,
        awayTeamId: 2,
        stadiumId: 1,
        scheduledAt: "2026-06-11T15:00:00Z",
        stage,
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects invalid stage", () => {
    const result = CreateMatchBody.safeParse({
      homeTeamId: 1,
      awayTeamId: 2,
      stadiumId: 1,
      scheduledAt: "2026-06-11T15:00:00Z",
      stage: "super_final",
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative scores", () => {
    const result = CreateMatchBody.safeParse({
      homeTeamId: 1,
      awayTeamId: 2,
      stadiumId: 1,
      scheduledAt: "2026-06-11T15:00:00Z",
      stage: "group",
      homeScore: -1,
    });
    expect(result.success).toBe(false);
  });
});

describe("UpdateMatchBody", () => {
  it("accepts status transition to live", () => {
    const result = UpdateMatchBody.safeParse({ status: "live", homeScore: 0, awayScore: 0 });
    expect(result.success).toBe(true);
  });

  it("accepts null scores", () => {
    const result = UpdateMatchBody.safeParse({ homeScore: null, awayScore: null });
    expect(result.success).toBe(true);
  });
});

// ─── Gate validation ──────────────────────────────────────────────────────────

describe("CreateGateBody", () => {
  it("accepts valid gate input", () => {
    const result = CreateGateBody.safeParse({
      stadiumId: 1,
      gateLabel: "Gate A",
      type: "entry",
      capacity: 500,
    });
    expect(result.success).toBe(true);
  });

  it("accepts all gate types", () => {
    const types = ["entry", "exit", "both"] as const;
    for (const type of types) {
      const result = CreateGateBody.safeParse({
        stadiumId: 1,
        gateLabel: "Gate X",
        type,
        capacity: 300,
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects zero capacity", () => {
    const result = CreateGateBody.safeParse({
      stadiumId: 1,
      gateLabel: "Gate A",
      type: "entry",
      capacity: 0,
    });
    expect(result.success).toBe(false);
  });
});

describe("UpdateGateBody", () => {
  it("accepts status-only update", () => {
    const statuses = ["open", "closed", "restricted"] as const;
    for (const status of statuses) {
      const result = UpdateGateBody.safeParse({ status });
      expect(result.success).toBe(true);
    }
  });

  it("accepts flow increment", () => {
    const result = UpdateGateBody.safeParse({ currentFlow: 125 });
    expect(result.success).toBe(true);
  });
});

// ─── Crowd alert validation ───────────────────────────────────────────────────

describe("CreateCrowdAlertBody", () => {
  it("accepts valid alert input", () => {
    const result = CreateCrowdAlertBody.safeParse({
      stadiumId: 1,
      type: "overcrowding",
      severity: "high",
      message: "Section D is at 110% capacity",
    });
    expect(result.success).toBe(true);
  });

  it("accepts all severity levels", () => {
    const severities = ["low", "medium", "high", "critical"] as const;
    for (const severity of severities) {
      const result = CreateCrowdAlertBody.safeParse({
        stadiumId: 1,
        type: "security",
        severity,
        message: "Test alert",
      });
      expect(result.success).toBe(true);
    }
  });

  it("accepts all alert types", () => {
    const types = ["overcrowding", "security", "emergency", "weather", "medical"] as const;
    for (const type of types) {
      const result = CreateCrowdAlertBody.safeParse({
        stadiumId: 1,
        type,
        severity: "low",
        message: "Test",
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects empty message", () => {
    const result = CreateCrowdAlertBody.safeParse({
      stadiumId: 1,
      type: "overcrowding",
      severity: "high",
      message: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("UpdateCrowdAlertBody", () => {
  it("accepts resolve action", () => {
    const result = UpdateCrowdAlertBody.safeParse({ status: "resolved" });
    expect(result.success).toBe(true);
  });

  it("rejects invalid status", () => {
    const result = UpdateCrowdAlertBody.safeParse({ status: "pending" });
    expect(result.success).toBe(false);
  });
});

// ─── Query param validation ───────────────────────────────────────────────────

describe("ListMatchesQueryParams", () => {
  it("accepts empty params", () => {
    const result = ListMatchesQueryParams.safeParse({});
    expect(result.success).toBe(true);
  });

  it("accepts valid status filter", () => {
    const result = ListMatchesQueryParams.safeParse({ status: "live" });
    expect(result.success).toBe(true);
  });

  it("rejects invalid status", () => {
    const result = ListMatchesQueryParams.safeParse({ status: "ongoing" });
    expect(result.success).toBe(false);
  });
});

describe("ListCrowdAlertsQueryParams", () => {
  it("accepts severity filter", () => {
    const result = ListCrowdAlertsQueryParams.safeParse({ severity: "critical" });
    expect(result.success).toBe(true);
  });

  it("accepts status filter", () => {
    const result = ListCrowdAlertsQueryParams.safeParse({ status: "active" });
    expect(result.success).toBe(true);
  });
});
