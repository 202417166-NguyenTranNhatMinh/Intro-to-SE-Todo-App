import { Router } from "express";
import { respondToInvitation } from "../controllers/invitationController";
import { requireAuth } from "../middlewares/requireAuth";
import { requireUsername } from "../middlewares/requireUsername";

const router = Router();
router.post(
  "/:token/respond",
  requireAuth,
  requireUsername,
  respondToInvitation,
);
export default router;
