import { Schema, model } from "mongoose";

const jobSchema = new Schema(
  {
    externalId: { type: Number, required: true, unique: true },
    title: { type: String, required: true },
    text: { type: String, required: true }, // full description, used for matching
  },
  { timestamps: true },
);

export const Job = model("Job", jobSchema);
