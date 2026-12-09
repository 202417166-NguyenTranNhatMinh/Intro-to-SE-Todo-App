import { Router } from "express";
import { createInvitation } from "../controllers/invitationController";
import { createGroup, listGroups } from "../controllers/groupController";
import { requireAuth } from "../middlewares/requireAuth";
import { requireUsername } from "../middlewares/requireUsername";

const router = Router();

router.post("/", requireAuth, requireUsername, createGroup);
router.get("/", requireAuth, requireUsername, listGroups);
router.post(
  "/:groupId/invitations",
  requireAuth,
  requireUsername,
  createInvitation,
);

export default router;
