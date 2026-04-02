import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { GetUserParams, UpdateUserBody, UpdateUserParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatUser(user: typeof usersTable.$inferSelect) {
  return {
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
  };
}

router.get("/users/:userId", async (req, res) => {
  const parsed = GetUserParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, parsed.data.userId)).limit(1);
  if (!user) {
    const [byMedId] = await db.select().from(usersTable).where(eq(usersTable.medicalId, parsed.data.userId)).limit(1);
    if (!byMedId) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json(formatUser(byMedId));
    return;
  }
  res.json(formatUser(user));
});

router.put("/users/:userId", async (req, res) => {
  const paramsParsed = UpdateUserParams.safeParse(req.params);
  const bodyParsed = UpdateUserBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const data = bodyParsed.data;
  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.bloodType !== undefined) updateData.bloodType = data.bloodType;
  if (data.allergies !== undefined) updateData.allergies = data.allergies;
  if (data.medicalConditions !== undefined) updateData.medicalConditions = data.medicalConditions;
  if (data.emergencyContact !== undefined) updateData.emergencyContact = data.emergencyContact;
  if (data.emergencyContactPhone !== undefined) updateData.emergencyContactPhone = data.emergencyContactPhone;

  const [updated] = await db.update(usersTable).set(updateData).where(eq(usersTable.id, paramsParsed.data.userId)).returning();
  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(formatUser(updated));
});

router.get("/users/:userId/qr", async (req, res) => {
  const { userId } = req.params;
  let user;
  const [byId] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!byId) {
    const [byMedId] = await db.select().from(usersTable).where(eq(usersTable.medicalId, userId)).limit(1);
    user = byMedId;
  } else {
    user = byId;
  }
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const qrData = JSON.stringify({
    medicalId: user.medicalId,
    name: user.name,
    bloodType: user.bloodType,
    allergies: user.allergies,
    medicalConditions: user.medicalConditions,
    emergencyContact: user.emergencyContact,
    emergencyContactPhone: user.emergencyContactPhone,
  });
  res.json({
    userId: user.id,
    medicalId: user.medicalId,
    qrData,
    name: user.name,
    bloodType: user.bloodType,
    allergies: user.allergies,
    medicalConditions: user.medicalConditions,
  });
});

export default router;
