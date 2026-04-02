import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import { db } from "@workspace/db";
import { emergencyMediaTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { broadcastToAll } from "../lib/ws.js";

const router: IRouter = Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.resolve(process.cwd(), "uploads"));
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm", "video/quicktime"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Unsupported file type"));
    }
  },
});

function formatMedia(m: typeof emergencyMediaTable.$inferSelect) {
  return {
    id: m.id,
    emergencyId: m.emergencyId,
    ambulanceId: m.ambulanceId,
    ambulanceName: m.ambulanceName,
    fileType: m.fileType,
    fileName: m.fileName,
    filePath: m.filePath,
    mimeType: m.mimeType,
    caption: m.caption,
    uploadedAt: m.uploadedAt.toISOString(),
  };
}

router.get("/emergencies/:emergencyId/media", async (req, res) => {
  const media = await db
    .select()
    .from(emergencyMediaTable)
    .where(eq(emergencyMediaTable.emergencyId, req.params.emergencyId));
  media.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
  res.json(media.map(formatMedia));
});

router.post(
  "/emergencies/:emergencyId/media",
  upload.single("file"),
  async (req, res) => {
    const { emergencyId } = req.params;
    const file = req.file;

    if (!file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    const { ambulanceId, ambulanceName, caption } = req.body as {
      ambulanceId?: string;
      ambulanceName?: string;
      caption?: string;
    };

    const fileType = file.mimetype.startsWith("video/") ? "video" : "image";
    const filePath = `/api/uploads/${file.filename}`;

    const [media] = await db
      .insert(emergencyMediaTable)
      .values({
        id: randomUUID(),
        emergencyId,
        ambulanceId: ambulanceId ?? null,
        ambulanceName: ambulanceName ?? null,
        fileType,
        fileName: file.originalname,
        filePath,
        mimeType: file.mimetype,
        caption: caption ?? null,
      })
      .returning();

    const formatted = formatMedia(media);
    broadcastToAll({ type: "NEW_MEDIA", data: formatted });

    res.status(201).json(formatted);
  }
);

export default router;
