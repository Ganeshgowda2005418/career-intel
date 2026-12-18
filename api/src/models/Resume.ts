import { Schema, model } from "mongoose";

const resumeSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    filename: String,
    pages: Number,
    text: { type: String, required: true },
    skills: [String],
  },
  { timestamps: true },
);

export const Resume = model("Resume", resumeSchema);
