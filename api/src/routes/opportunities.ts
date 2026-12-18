import { Router } from "express";
import { model, Schema } from "mongoose";
import { requireAuth, type AuthedRequest } from "../middleware/requireAuth";
import { Resume } from "../models/Resume";
import { ML_URL } from "../config";

import { greenhouse, extra, level, inIndia, region } from "./discovery";
const boards = [...greenhouse, "FamPay", "Notion", "Linear", "PostHog", "Ramp"];
const stages = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
const schema = new Schema(
  {
    user: { type: String, required: true },
    key: { type: String, required: true },
    title: String,
    company: String,
    location: String,
    url: String,
    stage: { type: String, enum: stages, default: "Saved" },
  },
  { timestamps: true },
);
schema.index({ user: 1, key: 1 }, { unique: true });
const Entry = model("CareerApplication", schema);
type Posting = {
  key: string;
  title: string;
  company: string;
  location: string;
  url: string;
  description: string;
  remote: boolean;
  date: string;
  salary: string;
};
const cache = new Map<string, { until: number; data: Promise<Posting[]> }>();
async function fetchBoard(company: string): Promise<Posting[]> {
  if (greenhouse.includes(company) || company === "FamPay")
    return extra(company);
  const res = await fetch(
    "https://api.ashbyhq.com/posting-api/job-board/" +
      company.toLowerCase() +
      "?includeCompensation=true",
    { signal: AbortSignal.timeout(18000) },
  );
  if (!res.ok) throw Error();
  const { jobs } = (await res.json()) as {
    jobs: Array<{
      isListed: boolean;
      id: string;
      title: string;
      location: string;
      applyUrl: string;
      descriptionPlain: string;
      isRemote: boolean;
      publishedAt: string;
      compensation?: { compensationTierSummary?: string };
    }>;
  };
  return jobs
    .filter(
      (j) =>
        j.isListed &&
        j.applyUrl?.startsWith("https://jobs.ashbyhq.com/") &&
        j.descriptionPlain,
    )
    .map((j) => ({
      key: j.id,
      company,
      title: j.title,
      location: j.location || "Unspecified",
      url: j.applyUrl,
      description: j.descriptionPlain.slice(0, 16000),
      remote: j.isRemote,
      date: j.publishedAt,
      salary: j.compensation?.compensationTierSummary || "",
    }));
}
function board(company: string) {
  let item = cache.get(company);
  if (!item || item.until < Date.now()) {
    const data = fetchBoard(company);
    item = { until: Date.now() + 900000, data };
    cache.set(company, item);
    data.catch(() => {
      if (cache.get(company)?.data === data) cache.delete(company);
    });
  }
  return item.data;
}
async function listings() {
  const sets = await Promise.allSettled(boards.map(board));
  const jobs = sets.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
  return {
    jobs: [...new Map(jobs.map((j) => [j.key, j])).values()],
    offline: boards.filter((_, i) => sets[i]?.status === "rejected"),
  };
}
export const opportunities = Router();
opportunities.use(requireAuth);
const active = new Set<string>();
opportunities.get("/jobs", async (req, res) => {
  const user = String((req as AuthedRequest).userId);
  if (active.has(user)) {
    res
      .status(429)
      .json({ error: "A search is already running. Try again shortly." });
    return;
  }
  active.add(user);
  try {
    const resume = await Resume.findOne({ user }).sort({ createdAt: -1 });
    if (!resume) {
      res
        .status(404)
        .json({ error: "Upload a resume in Resume & ATS before searching." });
      return;
    }
    const { jobs, offline } = await listings();
    if (offline.length === boards.length) throw Error();
    const query = String(req.query.q || "")
      .trim()
      .toLowerCase()
      .split(/\s+/);
    const where = String(req.query.where || "")
      .trim()
      .toLowerCase();
    const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
    const pool = jobs
      .map((j) => ({ ...j, level: level(j.title, j.description) }))
      .filter(
        (j) =>
          query.every((q) =>
            (j.title + " " + j.company).toLowerCase().includes(q),
          ) &&
          (req.query.india !== "true" || inIndia(j.location)) &&
          (!req.query.level ||
            j.level === req.query.level ||
            (req.query.level === "Early career" &&
              ["Fresher", "Internship", "Junior"].includes(j.level))) &&
          region(j.location).includes(region(where)) &&
          (req.query.remote !== "true" || j.remote),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    const batch = pool.slice((page - 1) * 40, page * 40);
    if (!batch.length) {
      res.json({ jobs: [], offline, total: pool.length });
      return;
    }
    const r = await fetch(ML_URL + "/match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(90000),
      body: JSON.stringify({
        resume_text: resume.text,
        jobs: batch.map((j) => j.title + "\n" + j.description),
      }),
    });
    if (!r.ok) throw Error();
    const results = (await r.json()) as {
      index: number;
      matched_skills: string[];
      missing_skills: string[];
    }[];
    res.json({
      total: pool.length,
      offline,
      jobs: results.map((m) => ({
        ...batch[m.index],
        matched: m.matched_skills,
        missing: m.missing_skills,
      })),
    });
  } catch {
    res.status(502).json({
      error:
        "Search unavailable. Check the job feeds and ML service, then retry.",
    });
  } finally {
    active.delete(user);
  }
});
opportunities
  .route("/applications")
  .get(async (req, res) => {
    try {
      res.json(
        await Entry.find({ user: String((req as AuthedRequest).userId) })
          .sort({ updatedAt: -1 })
          .select("-user"),
      );
    } catch {
      res.status(503).json({ error: "Could not load applications." });
    }
  })
  .put(async (req, res) => {
    const { key, stage } = req.body || {};
    if (typeof key !== "string" || !stages.includes(stage)) {
      res.sendStatus(400);
      return;
    }
    const filter = { user: String((req as AuthedRequest).userId), key };
    try {
      let entry = await Entry.findOneAndUpdate(
        filter,
        { stage },
        { new: true },
      );
      if (!entry) {
        const job = (await listings()).jobs.find((j) => j.key === key);
        if (!job) {
          res
            .status(404)
            .json({ error: "Listing unavailable. Refresh your search." });
          return;
        }
        const { title, company, location, url } = job;
        entry = await Entry.findOneAndUpdate(
          filter,
          { $set: { stage }, $setOnInsert: { title, company, location, url } },
          { upsert: true, new: true },
        );
      }
      res.json(entry);
    } catch {
      res.status(503).json({ error: "Unable to save changes." });
    }
  })
  .delete(async (req, res) => {
    if (typeof req.body?.key !== "string") {
      res.sendStatus(400);
      return;
    }
    try {
      await Entry.deleteOne({
        user: String((req as AuthedRequest).userId),
        key: req.body.key,
      });
      res.json({ ok: true });
    } catch {
      res.sendStatus(503);
    }
  });
