import { Router } from "express";
import {
  getUsernameAvailability,
  confirmUsername,
  changeCurrentUsername,
} from "../controllers/usernameController";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();
router.get("/username-availability", requireAuth, getUsernameAvailability);
router.patch("/me/username", requireAuth, confirmUsername);
router.patch("/me/username/change", requireAuth, changeCurrentUsername);
export default router;
