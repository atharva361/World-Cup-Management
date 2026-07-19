import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, stadiumsTable, gatesTable, crowdAlertsTable } from "@workspace/db";
import {
  CreateStadiumBody,
  UpdateStadiumBody,
  GetStadiumParams,
  UpdateStadiumParams,
  DeleteStadiumParams,
  GetStadiumGatesParams,
  GetStadiumAlertsParams,
  CreateStadiumResponse,
  UpdateStadiumResponse,
  GetStadiumResponse,
  ListStadiumsResponse,
  GetStadiumGatesResponse,
  GetStadiumAlertsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/stadiums", async (req, res): Promise<void> => {
  const stadiums = await db.select().from(stadiumsTable).orderBy(stadiumsTable.name);
  res.json(ListStadiumsResponse.parse(stadiums));
});

router.post("/stadiums", async (req, res): Promise<void> => {
  const parsed = CreateStadiumBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [stadium] = await db.insert(stadiumsTable).values(parsed.data).returning();
  res.status(201).json(CreateStadiumResponse.parse(stadium));
});

router.get("/stadiums/:stadiumId/gates", async (req, res): Promise<void> => {
  const params = GetStadiumGatesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [stadium] = await db
    .select()
    .from(stadiumsTable)
    .where(eq(stadiumsTable.id, params.data.stadiumId));
  if (!stadium) {
    res.status(404).json({ error: "Stadium not found" });
    return;
  }
  const gates = await db
    .select()
    .from(gatesTable)
    .where(eq(gatesTable.stadiumId, params.data.stadiumId))
    .orderBy(gatesTable.gateLabel);
  res.json(GetStadiumGatesResponse.parse(gates));
});

router.get("/stadiums/:stadiumId/alerts", async (req, res): Promise<void> => {
  const params = GetStadiumAlertsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [stadium] = await db
    .select()
    .from(stadiumsTable)
    .where(eq(stadiumsTable.id, params.data.stadiumId));
  if (!stadium) {
    res.status(404).json({ error: "Stadium not found" });
    return;
  }
  const alerts = await db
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
    .leftJoin(stadiumsTable, eq(crowdAlertsTable.stadiumId, stadiumsTable.id))
    .where(eq(crowdAlertsTable.stadiumId, params.data.stadiumId))
    .orderBy(crowdAlertsTable.createdAt);
  res.json(GetStadiumAlertsResponse.parse(alerts));
});

router.get("/stadiums/:stadiumId", async (req, res): Promise<void> => {
  const params = GetStadiumParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [stadium] = await db
    .select()
    .from(stadiumsTable)
    .where(eq(stadiumsTable.id, params.data.stadiumId));
  if (!stadium) {
    res.status(404).json({ error: "Stadium not found" });
    return;
  }
  res.json(GetStadiumResponse.parse(stadium));
});

router.patch("/stadiums/:stadiumId", async (req, res): Promise<void> => {
  const params = UpdateStadiumParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateStadiumBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [stadium] = await db
    .update(stadiumsTable)
    .set(parsed.data)
    .where(eq(stadiumsTable.id, params.data.stadiumId))
    .returning();
  if (!stadium) {
    res.status(404).json({ error: "Stadium not found" });
    return;
  }
  res.json(UpdateStadiumResponse.parse(stadium));
});

router.delete("/stadiums/:stadiumId", async (req, res): Promise<void> => {
  const params = DeleteStadiumParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [stadium] = await db
    .delete(stadiumsTable)
    .where(eq(stadiumsTable.id, params.data.stadiumId))
    .returning();
  if (!stadium) {
    res.status(404).json({ error: "Stadium not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
