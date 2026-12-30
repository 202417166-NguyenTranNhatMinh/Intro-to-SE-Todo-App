import { Router, type RequestHandler } from "express";
import {
  register, login, requestReset, confirmReset, confirmEmail,
  getCurrentUser,
  googleCallback,
  logout,
  startGoogleLogin,
} from "../controllers/authController";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

// Bound password derivations per IP in this process.
const attempts = new Map<string, { until: number; count: number }>();
const limitAuth: RequestHandler = (req, res, next) => {
  const key = req.path + ":" + req.ip;
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.until <= now) {
    for (const [id, item] of attempts) if (item.until <= now) attempts.delete(id);
    attempts.set(key, { until: now + 60000, count: 1 });
  } else if (++entry.count > (req.path === "/forgot-password" ? 3 : 10)) {
    res.status(429).json({ status: 429, message: "Too many attempts. Try again in a minute.", data: null });
    return;
  }
  next();
};

router.post("/register", limitAuth, register);
router.post("/verify-email", limitAuth, confirmEmail);
router.post("/login", limitAuth, login);
router.post("/forgot-password", limitAuth, requestReset);
router.post("/reset-password", limitAuth, confirmReset);
router.get("/google", startGoogleLogin);
router.get("/google/callback", googleCallback);
router.get("/me", requireAuth, getCurrentUser);
router.post("/logout", logout);

export default router;
