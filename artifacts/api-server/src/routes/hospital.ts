import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { hospitalsTable, emergenciesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { LoginHospitalBody } from "@workspace/api-zod";
import { randomUUID } from "crypto";

const router: IRouter = Router();

const SEED_HOSPITALS = [
  { id: randomUUID(), name: "City General Hospital", code: "HOSPITAL001" },
  { id: randomUUID(), name: "Metro Medical Center", code: "HOSPITAL002" },
];

async function ensureHospitals() {
  for (const h of SEED_HOSPITALS) {
    const existing = await db.select().from(hospitalsTable).where(eq(hospitalsTable.code, h.code)).limit(1);
    if (existing.length === 0) {
      await db.insert(hospitalsTable).values(h).onConflictDoNothing();
    }
  }
}

router.post("/hospital/login", async (req, res) => {
  await ensureHospitals();
  const parsed = LoginHospitalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const [hospital] = await db.select().from(hospitalsTable).where(eq(hospitalsTable.code, parsed.data.code)).limit(1);
  if (!hospital) {
    res.status(404).json({ error: "Hospital not found. Try HOSPITAL001 or HOSPITAL002." });
    return;
  }
  res.json({
    id: hospital.id,
    name: hospital.name,
    code: hospital.code,
    createdAt: hospital.createdAt.toISOString(),
  });
});

router.get("/hospital/cases", async (_req, res) => {
  const emergencies = await db.select().from(emergenciesTable);
  emergencies.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  res.json(emergencies.map(e => ({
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
  })));
});

export default router;
