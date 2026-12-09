import { Router } from "express";
import { respondToInvitation, countPendingInvitations } from "../controllers/invitationController";
import { requireAuth } from "../middlewares/requireAuth";
import { requireUsername } from "../middlewares/requireUsername";

const router = Router();
router.get("/pending/count", requireAuth, requireUsername, countPendingInvitations);
router.post(
  "/:token/respond",
  requireAuth,
  requireUsername,
  respondToInvitation,
);
export default router;
