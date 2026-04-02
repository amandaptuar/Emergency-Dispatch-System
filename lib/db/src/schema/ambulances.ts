import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ambulancesTable = pgTable("ambulances", {
  id: text("id").primaryKey(),
  driverName: text("driver_name").notNull(),
  vehicleNumber: text("vehicle_number").notNull(),
  mobileNumber: text("mobile_number").notNull().unique(),
  status: text("status").notNull().default("available"),
  currentEmergencyId: text("current_emergency_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAmbulanceSchema = createInsertSchema(ambulancesTable).omit({ createdAt: true });
export type InsertAmbulance = z.infer<typeof insertAmbulanceSchema>;
export type Ambulance = typeof ambulancesTable.$inferSelect;
