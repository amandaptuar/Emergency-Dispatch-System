import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { LoginUserBody, RegisterUserBody } from "@workspace/api-zod";
import { randomUUID } from "crypto";

const router: IRouter = Router();

router.post("/auth/login", async (req, res) => {
  const parsed = LoginUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const { mobileNumber } = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.mobileNumber, mobileNumber)).limit(1);
  if (!user) {
    res.status(404).json({ error: "User not found. Please register first." });
    return;
  }
  res.json({
    user: {
      id: user.id,
      mobileNumber: user.mobileNumber,
      name: user.name,
      bloodType: user.bloodType,
      allergies: user.allergies,
      medicalConditions: user.medicalConditions,
      emergencyContact: user.emergencyContact,
      emergencyContactPhone: user.emergencyContactPhone,
      medicalId: user.medicalId,
      createdAt: user.createdAt.toISOString(),
    },
    token: `user-${user.id}`,
  });
});

router.post("/auth/register", async (req, res) => {
  const parsed = RegisterUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const data = parsed.data;
  const id = randomUUID();
  const medicalId = `MED-${Date.now().toString(36).toUpperCase()}-${id.slice(0, 4).toUpperCase()}`;

  const existing = await db.select().from(usersTable).where(eq(usersTable.mobileNumber, data.mobileNumber)).limit(1);
  if (existing.length > 0) {
    const user = existing[0];
    res.json({
      user: {
        id: user.id,
        mobileNumber: user.mobileNumber,
        name: user.name,
        bloodType: user.bloodType,
        allergies: user.allergies,
        medicalConditions: user.medicalConditions,
        emergencyContact: user.emergencyContact,
        emergencyContactPhone: user.emergencyContactPhone,
        medicalId: user.medicalId,
        createdAt: user.createdAt.toISOString(),
      },
      token: `user-${user.id}`,
    });
    return;
  }

  const [user] = await db.insert(usersTable).values({
    id,
    mobileNumber: data.mobileNumber,
    name: data.name,
    bloodType: data.bloodType ?? null,
    allergies: data.allergies ?? null,
    medicalConditions: data.medicalConditions ?? null,
    emergencyContact: data.emergencyContact ?? null,
    emergencyContactPhone: data.emergencyContactPhone ?? null,
    medicalId,
  }).returning();

  res.status(201).json({
    user: {
      id: user.id,
      mobileNumber: user.mobileNumber,
      name: user.name,
      bloodType: user.bloodType,
      allergies: user.allergies,
      medicalConditions: user.medicalConditions,
      emergencyContact: user.emergencyContact,
      emergencyContactPhone: user.emergencyContactPhone,
      medicalId: user.medicalId,
      createdAt: user.createdAt.toISOString(),
    },
    token: `user-${user.id}`,
  });
});

export default router;
