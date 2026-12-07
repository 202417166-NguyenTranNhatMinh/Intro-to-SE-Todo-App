import { Router } from "express";
import { createInvitation } from "../controllers/invitationController";
import { createGroup } from "../controllers/groupController";
import { requireAuth } from "../middlewares/requireAuth";
import { requireUsername } from "../middlewares/requireUsername";

const router = Router();

router.post("/", requireAuth, requireUsername, createGroup);
router.post(
  "/:groupId/invitations",
  requireAuth,
  requireUsername,
  createInvitation,
);

export default router;
