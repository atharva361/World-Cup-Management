import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const gateTypeEnum = ["entry", "exit", "both"] as const;
export const gateStatusEnum = ["open", "closed", "restricted"] as const;

export const gatesTable = pgTable("gates", {
  id: serial("id").primaryKey(),
  stadiumId: integer("stadium_id").notNull(),
  gateLabel: text("gate_label").notNull(),
  type: text("type").notNull().default("entry"),
  status: text("status").notNull().default("open"),
  capacity: integer("capacity").notNull(),
  currentFlow: integer("current_flow").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertGateSchema = createInsertSchema(gatesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertGate = z.infer<typeof insertGateSchema>;
export type Gate = typeof gatesTable.$inferSelect;
