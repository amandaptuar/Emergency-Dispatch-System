import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { ambulancesTable, emergenciesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  CreateAmbulanceBody,
  LoginAmbulanceBody,
  AssignAmbulanceToEmergencyParams,
  AssignAmbulanceToEmergencyBody,
} from "@workspace/api-zod";
import { randomUUID } from "crypto";
import { broadcastToAll } from "../lib/ws.js";

const router: IRouter = Router();

function formatAmbulance(a: typeof ambulancesTable.$inferSelect) {
  return {
    id: a.id,
    driverName: a.driverName,
    vehicleNumber: a.vehicleNumber,
    mobileNumber: a.mobileNumber,
    status: a.status,
    currentEmergencyId: a.currentEmergencyId,
    createdAt: a.createdAt.toISOString(),
  };
}

router.get("/ambulances", async (_req, res) => {
  const ambulances = await db.select().from(ambulancesTable);
  res.json(ambulances.map(formatAmbulance));
});

router.post("/ambulances", async (req, res) => {
  const parsed = CreateAmbulanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const existing = await db.select().from(ambulancesTable).where(eq(ambulancesTable.mobileNumber, parsed.data.mobileNumber)).limit(1);
  if (existing.length > 0) {
    res.json(formatAmbulance(existing[0]));
    return;
  }
  const [ambulance] = await db.insert(ambulancesTable).values({
    id: randomUUID(),
    driverName: parsed.data.driverName,
    vehicleNumber: parsed.data.vehicleNumber,
    mobileNumber: parsed.data.mobileNumber,
    status: "available",
  }).returning();
  res.status(201).json(formatAmbulance(ambulance));
});

router.post("/ambulances/login", async (req, res) => {
  const parsed = LoginAmbulanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const [ambulance] = await db.select().from(ambulancesTable).where(eq(ambulancesTable.mobileNumber, parsed.data.mobileNumber)).limit(1);
  if (!ambulance) {
    res.status(404).json({ error: "Ambulance not found. Please register your vehicle first." });
    return;
  }
  res.json(formatAmbulance(ambulance));
});

router.post("/ambulances/:ambulanceId/assign", async (req, res) => {
  const paramsParsed = AssignAmbulanceToEmergencyParams.safeParse(req.params);
  const bodyParsed = AssignAmbulanceToEmergencyBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const { ambulanceId } = paramsParsed.data;
  const { emergencyId } = bodyParsed.data;

  const [ambulance] = await db.select().from(ambulancesTable).where(eq(ambulancesTable.id, ambulanceId)).limit(1);
  if (!ambulance) {
    res.status(404).json({ error: "Ambulance not found" });
    return;
  }

  await db.update(ambulancesTable).set({ status: "busy", currentEmergencyId: emergencyId }).where(eq(ambulancesTable.id, ambulanceId));

  const [emergency] = await db.update(emergenciesTable)
    .set({ status: "assigned", ambulanceId, ambulanceName: `${ambulance.driverName} (${ambulance.vehicleNumber})`, updatedAt: new Date() })
    .where(eq(emergenciesTable.id, emergencyId))
    .returning();

  if (!emergency) {
    res.status(404).json({ error: "Emergency not found" });
    return;
  }

  const formatted = {
    id: emergency.id,
    userId: emergency.userId,
    userName: emergency.userName,
    userMobile: emergency.userMobile,
    bloodType: emergency.bloodType,
    allergies: emergency.allergies,
    medicalConditions: emergency.medicalConditions,
    medicalId: emergency.medicalId,
    latitude: emergency.latitude,
    longitude: emergency.longitude,
    status: emergency.status,
    heartRate: emergency.heartRate,
    ambulanceId: emergency.ambulanceId,
    ambulanceName: emergency.ambulanceName,
    notes: emergency.notes,
    createdAt: emergency.createdAt.toISOString(),
    updatedAt: emergency.updatedAt.toISOString(),
  };
  broadcastToAll({ type: "AMBULANCE_ASSIGNED", data: formatted });
  res.json(formatted);
});

export default router;
