import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, matchesTable, teamsTable, stadiumsTable } from "@workspace/db";
import {
  CreateMatchBody,
  UpdateMatchBody,
  GetMatchParams,
  UpdateMatchParams,
  DeleteMatchParams,
  ListMatchesQueryParams,
  CreateMatchResponse,
  UpdateMatchResponse,
  GetMatchResponse,
  ListMatchesResponse,
  GetLiveMatchesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichMatch(match: typeof matchesTable.$inferSelect) {
  const [homeTeam] = await db
    .select()
    .from(teamsTable)
    .where(eq(teamsTable.id, match.homeTeamId));
  const [awayTeam] = await db
    .select()
    .from(teamsTable)
    .where(eq(teamsTable.id, match.awayTeamId));
  const [stadium] = await db
    .select()
    .from(stadiumsTable)
    .where(eq(stadiumsTable.id, match.stadiumId));

  return {
    ...match,
    homeTeamName: homeTeam?.name ?? null,
    awayTeamName: awayTeam?.name ?? null,
    homeTeamCountryCode: homeTeam?.countryCode ?? null,
    awayTeamCountryCode: awayTeam?.countryCode ?? null,
    stadiumName: stadium?.name ?? null,
  };
}

router.get("/matches/live", async (_req, res): Promise<void> => {
  const matches = await db
    .select()
    .from(matchesTable)
    .where(eq(matchesTable.status, "live"))
    .orderBy(matchesTable.scheduledAt);

  const enriched = await Promise.all(matches.map(enrichMatch));
  res.json(GetLiveMatchesResponse.parse(enriched));
});

router.get("/matches", async (req, res): Promise<void> => {
  const query = ListMatchesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let dbQuery = db.select().from(matchesTable).$dynamic();

  if (query.data.status) {
    dbQuery = dbQuery.where(eq(matchesTable.status, query.data.status));
  } else if (query.data.stage) {
    dbQuery = dbQuery.where(eq(matchesTable.stage, query.data.stage));
  }

  const matches = await dbQuery.orderBy(matchesTable.scheduledAt);
  const enriched = await Promise.all(matches.map(enrichMatch));
  res.json(ListMatchesResponse.parse(enriched));
});

router.post("/matches", async (req, res): Promise<void> => {
  const parsed = CreateMatchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [match] = await db.insert(matchesTable).values(parsed.data).returning();
  const enriched = await enrichMatch(match);
  res.status(201).json(CreateMatchResponse.parse(enriched));
});

router.get("/matches/:matchId", async (req, res): Promise<void> => {
  const params = GetMatchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [match] = await db
    .select()
    .from(matchesTable)
    .where(eq(matchesTable.id, params.data.matchId));
  if (!match) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  const enriched = await enrichMatch(match);
  res.json(GetMatchResponse.parse(enriched));
});

router.patch("/matches/:matchId", async (req, res): Promise<void> => {
  const params = UpdateMatchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateMatchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [match] = await db
    .update(matchesTable)
    .set(parsed.data)
    .where(eq(matchesTable.id, params.data.matchId))
    .returning();
  if (!match) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  const enriched = await enrichMatch(match);
  res.json(UpdateMatchResponse.parse(enriched));
});

router.delete("/matches/:matchId", async (req, res): Promise<void> => {
  const params = DeleteMatchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [match] = await db
    .delete(matchesTable)
    .where(eq(matchesTable.id, params.data.matchId))
    .returning();
  if (!match) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
