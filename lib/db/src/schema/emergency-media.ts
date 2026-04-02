import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const emergencyMediaTable = pgTable("emergency_media", {
  id: text("id").primaryKey(),
  emergencyId: text("emergency_id").notNull(),
  ambulanceId: text("ambulance_id"),
  ambulanceName: text("ambulance_name"),
  fileType: text("file_type").notNull(), // "image" | "video"
  fileName: text("file_name").notNull(),
  filePath: text("file_path").notNull(),
  mimeType: text("mime_type").notNull(),
  caption: text("caption"),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
});

export const insertEmergencyMediaSchema = createInsertSchema(emergencyMediaTable).omit({ uploadedAt: true });
export type InsertEmergencyMedia = z.infer<typeof insertEmergencyMediaSchema>;
export type EmergencyMedia = typeof emergencyMediaTable.$inferSelect;
