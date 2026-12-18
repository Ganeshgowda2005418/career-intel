import { Router } from "express";
import { requireAuth, type AuthedRequest } from "../middleware/requireAuth";
import { Resume } from "../models/Resume";
import { Job } from "../models/Job";
import { ML_URL } from "../config";

export const matchRouter = Router();

interface MlResult {
  index: number;
  final_score: number;
  score: number;
  keyword_score: number;
  matched_skills: string[];
  missing_skills: string[];
}

matchRouter.post("/", requireAuth, async (req: AuthedRequest, res) => {
  const resume = await Resume.findOne({ user: req.userId }).sort({ createdAt: -1 });
  if (!resume) {
    res.status(404).json({ error: "Upload a resume first." });
    return;
  }
  const jobs = await Job.find().sort({ externalId: 1 });
  if (jobs.length === 0) {
    res.status(404).json({ error: "No jobs in the database. Run: npm run seed" });
    return;
  }

  const r = await fetch(`${ML_URL}/match`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resume_text: resume.text, jobs: jobs.map((j) => j.text) }),
    signal: AbortSignal.timeout(60_000),
  }).catch(() => null);

  if (!r) {
    res.status(503).json({ error: "Matching service unavailable" });
    return;
  }
  if (!r.ok) {
    res.status(502).json({ error: "Matching service returned an error" });
    return;
  }

  const ranked = (await r.json()) as MlResult[];
  const limit = Math.min(Number(req.query.limit) || 10, 50);

  res.json(
    ranked.slice(0, limit).map((m) => ({
      jobId: jobs[m.index].id,
      title: jobs[m.index].title,
      fitScore: m.final_score,
      semanticScore: m.score,
      keywordScore: m.keyword_score,
      matchedSkills: m.matched_skills,
      missingSkills: m.missing_skills,
    })),
  );
});
