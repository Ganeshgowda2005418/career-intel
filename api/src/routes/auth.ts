import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { JWT_SECRET } from "../config";
import { requireAuth, type AuthedRequest } from "../middleware/requireAuth";
export const authRouter = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(userId: string) {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: "7d" });
}

authRouter.post("/register", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (
    typeof email !== "string" ||
    !EMAIL_RE.test(email) ||
    typeof password !== "string" ||
    password.length < 8
  ) {
    res
      .status(400)
      .json({ error: "A valid email and a password of at least 8 characters are required." });
    return;
  }
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ email, passwordHash });
    res
      .status(201)
      .json({ token: signToken(user.id), user: { id: user.id, email: user.email } });
  } catch (err: any) {
    if (err?.code === 11000) {
      res.status(409).json({ error: "Email already registered." });
      return;
    }
    res.status(500).json({ error: "Could not register." });
  }
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  const user =
    typeof email === "string"
      ? await User.findOne({ email: email.toLowerCase().trim() })
      : null;
  const ok =
    user && typeof password === "string" && (await bcrypt.compare(password, user.passwordHash));
  if (!user || !ok) {
    // Same message for unknown email and wrong password, so attackers can't probe for accounts
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }
  res.json({ token: signToken(user.id), user: { id: user.id, email: user.email } });
});

authRouter.get("/me", requireAuth, async (req: AuthedRequest, res) => {
  const user = await User.findById(req.userId);
  if (!user) {
    res.status(404).json({ error: "User not found." });
    return;
  }
  res.json({ id: user.id, email: user.email });
});
