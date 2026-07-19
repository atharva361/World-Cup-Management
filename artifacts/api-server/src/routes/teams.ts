import { Router, type IRouter } from "express";
import { eq, asc } from "drizzle-orm";
import { db, teamsTable } from "@workspace/db";
import {
  CreateTeamBody,
  UpdateTeamBody,
  GetTeamParams,
  UpdateTeamParams,
  DeleteTeamParams,
  CreateTeamResponse,
  UpdateTeamResponse,
  GetTeamResponse,
  ListTeamsResponse,
  GetTeamStandingsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/teams/standings", async (_req, res): Promise<void> => {
  const teams = await db
    .select()
    .from(teamsTable)
    .orderBy(teamsTable.groupName, asc(teamsTable.points));

  // group by groupName, sort each group by points descending
  const grouped = new Map<string, typeof teams>();
  for (const team of teams) {
    const grp = team.groupName;
    if (!grouped.has(grp)) grouped.set(grp, []);
    grouped.get(grp)!.push(team);
  }

  const standings = Array.from(grouped.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([groupName, grpTeams]) => ({
      groupName,
      teams: grpTeams.sort((a, b) => b.points - a.points),
    }));

  res.json(GetTeamStandingsResponse.parse(standings));
});

router.get("/teams", async (_req, res): Promise<void> => {
  const teams = await db.select().from(teamsTable).orderBy(teamsTable.name);
  res.json(ListTeamsResponse.parse(teams));
});

router.post("/teams", async (req, res): Promise<void> => {
  const parsed = CreateTeamBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [team] = await db.insert(teamsTable).values(parsed.data).returning();
  res.status(201).json(CreateTeamResponse.parse(team));
});

router.get("/teams/:teamId", async (req, res): Promise<void> => {
  const params = GetTeamParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [team] = await db
    .select()
    .from(teamsTable)
    .where(eq(teamsTable.id, params.data.teamId));
  if (!team) {
    res.status(404).json({ error: "Team not found" });
    return;
  }
  res.json(GetTeamResponse.parse(team));
});

router.patch("/teams/:teamId", async (req, res): Promise<void> => {
  const params = UpdateTeamParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateTeamBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [team] = await db
    .update(teamsTable)
    .set(parsed.data)
    .where(eq(teamsTable.id, params.data.teamId))
    .returning();
  if (!team) {
    res.status(404).json({ error: "Team not found" });
    return;
  }
  res.json(UpdateTeamResponse.parse(team));
});

router.delete("/teams/:teamId", async (req, res): Promise<void> => {
  const params = DeleteTeamParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [team] = await db
    .delete(teamsTable)
    .where(eq(teamsTable.id, params.data.teamId))
    .returning();
  if (!team) {
    res.status(404).json({ error: "Team not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
