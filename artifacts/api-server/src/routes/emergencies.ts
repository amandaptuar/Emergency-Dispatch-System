import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { emergenciesTable, usersTable } from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import {
  CreateEmergencyBody,
  UpdateEmergencyBody,
  UpdateEmergencyParams,
  UpdateEmergencyLocationBody,
  UpdateEmergencyLocationParams,
  UpdateHeartRateBody,
  UpdateHeartRateParams,
  ListEmergenciesQueryParams,
} from "@workspace/api-zod";
import { randomUUID } from "crypto";
import { broadcastToAll } from "../lib/ws.js";

const router: IRouter = Router();

function formatEmergency(e: typeof emergenciesTable.$inferSelect) {
  return {
    id: e.id,
    userId: e.userId,
    userName: e.userName,
    userMobile: e.userMobile,
    bloodType: e.bloodType,
    allergies: e.allergies,
    medicalConditions: e.medicalConditions,
    medicalId: e.medicalId,
    latitude: e.latitude,
    longitude: e.longitude,
    status: e.status,
    heartRate: e.heartRate,
    ambulanceId: e.ambulanceId,
    ambulanceName: e.ambulanceName,
    notes: e.notes,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  };
}

router.get("/emergencies/stats", async (_req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const allEmergencies = await db.select().from(emergenciesTable);
  const totalActive = allEmergencies.filter(e => e.status === "active").length;
  const totalAssigned = allEmergencies.filter(e => e.status === "assigned").length;
  const totalResolved = allEmergencies.filter(e => e.status === "resolved").length;
  const totalToday = allEmergencies.filter(e => e.createdAt >= today).length;
  const withHeartRate = allEmergencies.filter(e => e.heartRate !== null);
  const averageHeartRate = withHeartRate.length > 0
    ? Math.round(withHeartRate.reduce((sum, e) => sum + (e.heartRate ?? 0), 0) / withHeartRate.length)
    : 0;

  res.json({ totalActive, totalAssigned, totalResolved, totalToday, averageHeartRate });
});

router.get("/emergencies", async (req, res) => {
  const parsed = ListEmergenciesQueryParams.safeParse(req.query);
  const status = parsed.success ? parsed.data.status : undefined;

  let query = db.select().from(emergenciesTable);
  const all = await query;
  let filtered = all;
  if (status && status !== "all") {
    filtered = all.filter(e => e.status === status);
  }
  filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  res.json(filtered.map(formatEmergency));
});

router.post("/emergencies", async (req, res) => {
  const parsed = CreateEmergencyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const data = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, data.userId)).limit(1);

  const id = randomUUID();
  const [emergency] = await db.insert(emergenciesTable).values({
    id,
    userId: data.userId,
    userName: user?.name ?? null,
    userMobile: user?.mobileNumber ?? null,
    bloodType: user?.bloodType ?? null,
    allergies: user?.allergies ?? null,
    medicalConditions: user?.medicalConditions ?? null,
    medicalId: user?.medicalId ?? null,
    latitude: data.latitude,
    longitude: data.longitude,
    status: "active",
    heartRate: data.heartRate ?? null,
    notes: data.notes ?? null,
  }).returning();

  const formatted = formatEmergency(emergency);
  broadcastToAll({ type: "NEW_EMERGENCY", data: formatted });

  res.status(201).json(formatted);
});

router.get("/emergencies/:emergencyId", async (req, res) => {
  const [e] = await db.select().from(emergenciesTable).where(eq(emergenciesTable.id, req.params.emergencyId)).limit(1);
  if (!e) {
    res.status(404).json({ error: "Emergency not found" });
    return;
  }
  res.json(formatEmergency(e));
});

router.patch("/emergencies/:emergencyId", async (req, res) => {
  const paramsParsed = UpdateEmergencyParams.safeParse(req.params);
  const bodyParsed = UpdateEmergencyBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const data = bodyParsed.data;
  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (data.status !== undefined) updateData.status = data.status;
  if (data.notes !== undefined) updateData.notes = data.notes;
  if (data.heartRate !== undefined) updateData.heartRate = data.heartRate;

  const [updated] = await db.update(emergenciesTable).set(updateData).where(eq(emergenciesTable.id, paramsParsed.data.emergencyId)).returning();
  if (!updated) {
    res.status(404).json({ error: "Emergency not found" });
    return;
  }
  const formatted = formatEmergency(updated);
  broadcastToAll({ type: "EMERGENCY_UPDATED", data: formatted });
  res.json(formatted);
});

router.patch("/emergencies/:emergencyId/location", async (req, res) => {
  const paramsParsed = UpdateEmergencyLocationParams.safeParse(req.params);
  const bodyParsed = UpdateEmergencyLocationBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const { latitude, longitude } = bodyParsed.data;
  const [updated] = await db.update(emergenciesTable)
    .set({ latitude, longitude, updatedAt: new Date() })
    .where(eq(emergenciesTable.id, paramsParsed.data.emergencyId))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Emergency not found" });
    return;
  }
  const formatted = formatEmergency(updated);
  broadcastToAll({ type: "LOCATION_UPDATED", data: formatted });
  res.json(formatted);
});

router.patch("/emergencies/:emergencyId/heartrate", async (req, res) => {
  const paramsParsed = UpdateHeartRateParams.safeParse(req.params);
  const bodyParsed = UpdateHeartRateBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const { heartRate } = bodyParsed.data;
  const [updated] = await db.update(emergenciesTable)
    .set({ heartRate, updatedAt: new Date() })
    .where(eq(emergenciesTable.id, paramsParsed.data.emergencyId))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Emergency not found" });
    return;
  }
  const formatted = formatEmergency(updated);
  broadcastToAll({ type: "HEARTRATE_UPDATED", data: formatted });
  res.json(formatted);
});

export default router;
