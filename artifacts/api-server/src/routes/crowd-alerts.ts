import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, crowdAlertsTable, stadiumsTable } from "@workspace/db";
import {
  CreateCrowdAlertBody,
  UpdateCrowdAlertBody,
  GetCrowdAlertParams,
  UpdateCrowdAlertParams,
  DeleteCrowdAlertParams,
  ListCrowdAlertsQueryParams,
  CreateCrowdAlertResponse,
  UpdateCrowdAlertResponse,
  GetCrowdAlertResponse,
  ListCrowdAlertsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const alertsWithStadium = () =>
  db
    .select({
      id: crowdAlertsTable.id,
      stadiumId: crowdAlertsTable.stadiumId,
      stadiumName: stadiumsTable.name,
      type: crowdAlertsTable.type,
      severity: crowdAlertsTable.severity,
      message: crowdAlertsTable.message,
      status: crowdAlertsTable.status,
      resolvedAt: crowdAlertsTable.resolvedAt,
      createdAt: crowdAlertsTable.createdAt,
      updatedAt: crowdAlertsTable.updatedAt,
    })
    .from(crowdAlertsTable)
    .leftJoin(stadiumsTable, eq(crowdAlertsTable.stadiumId, stadiumsTable.id));

router.get("/crowd-alerts", async (req, res): Promise<void> => {
  const query = ListCrowdAlertsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let dbQuery = alertsWithStadium().$dynamic();

  if (query.data.status) {
    dbQuery = dbQuery.where(eq(crowdAlertsTable.status, query.data.status));
  } else if (query.data.severity) {
    dbQuery = dbQuery.where(eq(crowdAlertsTable.severity, query.data.severity));
  }

  const alerts = await dbQuery.orderBy(crowdAlertsTable.createdAt);
  res.json(ListCrowdAlertsResponse.parse(alerts));
});

router.post("/crowd-alerts", async (req, res): Promise<void> => {
  const parsed = CreateCrowdAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [alert] = await db
    .insert(crowdAlertsTable)
    .values({ ...parsed.data, status: "active" })
    .returning();
  const [enriched] = await alertsWithStadium().where(
    eq(crowdAlertsTable.id, alert.id),
  );
  res.status(201).json(CreateCrowdAlertResponse.parse(enriched));
});

router.get("/crowd-alerts/:alertId", async (req, res): Promise<void> => {
  const params = GetCrowdAlertParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [alert] = await alertsWithStadium().where(
    eq(crowdAlertsTable.id, params.data.alertId),
  );
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json(GetCrowdAlertResponse.parse(alert));
});

router.patch("/crowd-alerts/:alertId", async (req, res): Promise<void> => {
  const params = UpdateCrowdAlertParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCrowdAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.status === "resolved") {
    updateData.resolvedAt = new Date();
  }

  const [updated] = await db
    .update(crowdAlertsTable)
    .set(updateData)
    .where(eq(crowdAlertsTable.id, params.data.alertId))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  const [enriched] = await alertsWithStadium().where(
    eq(crowdAlertsTable.id, updated.id),
  );
  res.json(UpdateCrowdAlertResponse.parse(enriched));
});

router.delete("/crowd-alerts/:alertId", async (req, res): Promise<void> => {
  const params = DeleteCrowdAlertParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [alert] = await db
    .delete(crowdAlertsTable)
    .where(eq(crowdAlertsTable.id, params.data.alertId))
    .returning();
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
