import { opportunities } from "./routes/opportunities";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import multer from "multer";
import { authRouter } from "./routes/auth";
import { matchRouter } from "./routes/match";
import { requireAuth, type AuthedRequest } from "./middleware/requireAuth";
import { Resume } from "./models/Resume";
import { ML_URL, MONGO_URL, PORT } from "./config";

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/match", matchRouter);
app.use("/api/opportunities", opportunities);

app.get("/health", async (_req, res) => {
  try {
    const r = await fetch(`${ML_URL}/health`);
    const ml = await r.json();
    res.json({ status: "ok", ml });
  } catch {
    res.status(503).json({ status: "degraded", ml: "unreachable" });
  }
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => cb(null, file.mimetype === "application/pdf"),
});

async function forwardToMl(
  path: string,
  file: Express.Multer.File,
  fields: Record<string, string> = {},
) {
  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(file.buffer)], { type: "application/pdf" }),
    file.originalname,
  );
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  return fetch(`${ML_URL}${path}`, { method: "POST", body: form });
}

app.post("/api/resume/parse", requireAuth, upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Upload a PDF in the 'file' field (max 5 MB)." });
    return;
  }
  const r = await forwardToMl("/parse", req.file).catch(() => null);
  if (!r) {
    res.status(503).json({ error: "Resume service unavailable" });
    return;
  }
  const data = await r.json();
  if (!r.ok) {
    res.status(r.status).json(data); // e.g. 422 for a scanned PDF
    return;
  }

  const { userId } = req as AuthedRequest;
  const resume = await Resume.create({
    user: userId,
    filename: req.file.originalname,
    pages: data.pages,
    text: data.text,
    skills: data.skills,
  });
  res.status(201).json({ id: resume.id, pages: data.pages, skills: data.skills });
});

app.post("/api/resume/ats", requireAuth, upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Upload a PDF in the 'file' field (max 5 MB)." });
    return;
  }
  try {
    const r = await forwardToMl("/ats", req.file, {
      job_description: String(req.body?.job_description ?? ""),
    });
    res.status(r.status).json(await r.json());
  } catch {
    res.status(503).json({ error: "Resume service unavailable" });
  }
});
app.get("/api/resume/latest", requireAuth, async (req, res) => {
  const { userId } = req as AuthedRequest;
  const resume = await Resume.findOne({ user: userId }).sort({ createdAt: -1 });
  if (!resume) {
    res.status(404).json({ error: "No resume uploaded yet." });
    return;
  }
  res.json({
    id: resume.id,
    filename: resume.filename,
    pages: resume.pages,
    skills: resume.skills,
    createdAt: resume.createdAt,
  });
});

async function main() {
  await mongoose.connect(MONGO_URL);
  console.log("MongoDB connected");
  app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
