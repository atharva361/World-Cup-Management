import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, gatesTable } from "@workspace/db";
import {
  CreateGateBody,
  UpdateGateBody,
  GetGateParams,
  UpdateGateParams,
  DeleteGateParams,
  CreateGateResponse,
  UpdateGateResponse,
  GetGateResponse,
  ListGatesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/gates", async (_req, res): Promise<void> => {
  const gates = await db
    .select()
    .from(gatesTable)
    .orderBy(gatesTable.stadiumId, gatesTable.gateLabel);
  res.json(ListGatesResponse.parse(gates));
});

router.post("/gates", async (req, res): Promise<void> => {
  const parsed = CreateGateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [gate] = await db.insert(gatesTable).values(parsed.data).returning();
  res.status(201).json(CreateGateResponse.parse(gate));
});

router.get("/gates/:gateId", async (req, res): Promise<void> => {
  const params = GetGateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [gate] = await db
    .select()
    .from(gatesTable)
    .where(eq(gatesTable.id, params.data.gateId));
  if (!gate) {
    res.status(404).json({ error: "Gate not found" });
    return;
  }
  res.json(GetGateResponse.parse(gate));
});

router.patch("/gates/:gateId", async (req, res): Promise<void> => {
  const params = UpdateGateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateGateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [gate] = await db
    .update(gatesTable)
    .set(parsed.data)
    .where(eq(gatesTable.id, params.data.gateId))
    .returning();
  if (!gate) {
    res.status(404).json({ error: "Gate not found" });
    return;
  }
  res.json(UpdateGateResponse.parse(gate));
});

router.delete("/gates/:gateId", async (req, res): Promise<void> => {
  const params = DeleteGateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [gate] = await db
    .delete(gatesTable)
    .where(eq(gatesTable.id, params.data.gateId))
    .returning();
  if (!gate) {
    res.status(404).json({ error: "Gate not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
