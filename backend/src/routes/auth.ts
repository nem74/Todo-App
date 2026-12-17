import { Response, Router } from "express";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, HttpError } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { config } from "../config";

const router = Router();

router.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false }));

const email = z.string().trim().toLowerCase().min(1, "Email is required").email("Enter a valid email");

const signupSchema = z.object({
  email,
  password: z.string().min(1, "Password is required").min(8, "Password must be at least 8 characters"),
});

const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

const cookieBase = {
  httpOnly: true,
  secure: config.isProd,
  sameSite: "lax" as const,
};

function issueSession(res: Response, userId: string) {
  const token = jwt.sign({}, config.jwtSecret, { subject: userId, expiresIn: "7d" });
  res.cookie("token", token, { ...cookieBase, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

router.post(
  "/signup",
  asyncHandler(async (req, res) => {
    const data = signupSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new HttpError(409, "An account with this email already exists");

    const passwordHash = await argon2.hash(data.password);

    try {
      const user = await prisma.user.create({ data: { email: data.email, passwordHash } });
      issueSession(res, user.id);
      res.status(201).json({ user: { id: user.id, email: user.email } });
    } catch (err: any) {
      if (err?.code === "P2002") throw new HttpError(409, "An account with this email already exists");
      throw err;
    }
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email: data.email } });
    const ok = user ? await argon2.verify(user.passwordHash, data.password) : false;
    if (!user || !ok) throw new HttpError(401, "Invalid email or password");

    issueSession(res, user.id);
    res.json({ user: { id: user.id, email: user.email } });
  })
);

router.post("/logout", (_req, res) => {
  res.clearCookie("token", cookieBase);
  res.json({ ok: true });
});

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.userId! } });
    if (!user) throw new HttpError(401, "Not authenticated");
    res.json({ user: { id: user.id, email: user.email } });
  })
);

export default router;