import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, stadiumsTable, teamsTable, matchesTable, gatesTable, crowdAlertsTable } from "@workspace/db";
import { GetDashboardSummaryResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [[teamCount], [matchCounts], [stadiumData], [gateCounts], [alertCounts]] =
    await Promise.all([
      db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(teamsTable),

      db
        .select({
          total: sql<number>`cast(count(*) as int)`,
          live: sql<number>`cast(sum(case when status = 'live' then 1 else 0 end) as int)`,
          completed: sql<number>`cast(sum(case when status = 'completed' then 1 else 0 end) as int)`,
          scheduled: sql<number>`cast(sum(case when status = 'scheduled' then 1 else 0 end) as int)`,
        })
        .from(matchesTable),

      db
        .select({
          totalStadiums: sql<number>`cast(count(*) as int)`,
          totalCapacity: sql<number>`cast(coalesce(sum(capacity), 0) as int)`,
          currentOccupancy: sql<number>`cast(coalesce(sum(current_occupancy), 0) as int)`,
        })
        .from(stadiumsTable),

      db
        .select({
          openGates: sql<number>`cast(sum(case when status = 'open' then 1 else 0 end) as int)`,
          closedGates: sql<number>`cast(sum(case when status = 'closed' then 1 else 0 end) as int)`,
        })
        .from(gatesTable),

      db
        .select({
          activeAlerts: sql<number>`cast(sum(case when status = 'active' then 1 else 0 end) as int)`,
          criticalAlerts: sql<number>`cast(sum(case when status = 'active' and severity = 'critical' then 1 else 0 end) as int)`,
        })
        .from(crowdAlertsTable),
    ]);

  const summary = {
    totalTeams: teamCount?.count ?? 0,
    totalMatches: matchCounts?.total ?? 0,
    matchesLive: matchCounts?.live ?? 0,
    matchesCompleted: matchCounts?.completed ?? 0,
    matchesScheduled: matchCounts?.scheduled ?? 0,
    totalStadiums: stadiumData?.totalStadiums ?? 0,
    totalCapacity: stadiumData?.totalCapacity ?? 0,
    currentOccupancy: stadiumData?.currentOccupancy ?? 0,
    openGates: gateCounts?.openGates ?? 0,
    closedGates: gateCounts?.closedGates ?? 0,
    activeAlerts: alertCounts?.activeAlerts ?? 0,
    criticalAlerts: alertCounts?.criticalAlerts ?? 0,
  };

  res.json(GetDashboardSummaryResponse.parse(summary));
});

export default router;
