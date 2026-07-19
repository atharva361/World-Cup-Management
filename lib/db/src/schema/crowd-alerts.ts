import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const alertTypeEnum = ["overcrowding", "security", "emergency", "weather", "medical"] as const;
export const alertSeverityEnum = ["low", "medium", "high", "critical"] as const;
export const alertStatusEnum = ["active", "resolved"] as const;

export const crowdAlertsTable = pgTable("crowd_alerts", {
  id: serial("id").primaryKey(),
  stadiumId: integer("stadium_id").notNull(),
  type: text("type").notNull(),
  severity: text("severity").notNull().default("low"),
  message: text("message").notNull(),
  status: text("status").notNull().default("active"),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertCrowdAlertSchema = createInsertSchema(crowdAlertsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertCrowdAlert = z.infer<typeof insertCrowdAlertSchema>;
export type CrowdAlert = typeof crowdAlertsTable.$inferSelect;
