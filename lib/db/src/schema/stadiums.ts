import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const stadiumStatusEnum = ["active", "inactive", "under_maintenance"] as const;

export const stadiumsTable = pgTable("stadiums", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  country: text("country").notNull(),
  capacity: integer("capacity").notNull(),
  currentOccupancy: integer("current_occupancy").notNull().default(0),
  status: text("status").notNull().default("active"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertStadiumSchema = createInsertSchema(stadiumsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertStadium = z.infer<typeof insertStadiumSchema>;
export type Stadium = typeof stadiumsTable.$inferSelect;
