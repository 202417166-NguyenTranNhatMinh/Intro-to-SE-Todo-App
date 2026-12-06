import { Router } from "express";
import {
  getUsernameAvailability,
  confirmUsername,
} from "../controllers/usernameController";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();
router.get("/username-availability", requireAuth, getUsernameAvailability);
router.patch("/me/username", requireAuth, confirmUsername);
export default router;
