import { readFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { MONGO_URL } from "../config";
import { Job } from "../models/Job";

interface RawJob {
  id: number;
  job: string;
}

async function main() {
  // api/src/scripts -> career-intel/eval/jobs.json
  const file = path.resolve(__dirname, "../../../eval/jobs.json");
  const raw: RawJob[] = JSON.parse(readFileSync(file, "utf-8"));

  await mongoose.connect(MONGO_URL);
  for (const j of raw) {
    const title = j.job.split(":")[0].trim();
    // upsert: running the seed twice updates jobs instead of duplicating them
    await Job.updateOne(
      { externalId: j.id },
      { $set: { title, text: j.job } },
      { upsert: true },
    );
  }
  console.log(`Seeded ${raw.length} jobs`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
