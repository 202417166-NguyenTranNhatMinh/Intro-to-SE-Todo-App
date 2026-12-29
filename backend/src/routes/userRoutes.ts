import { streamAssignedTasks } from "../controllers/groupEventController";
import { requireUsername } from "../middlewares/requireUsername";
import { listAssignedTasks } from "../controllers/groupTaskController";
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
router.get("/me/group-tasks", requireAuth, requireUsername, listAssignedTasks);
router.get("/me/group-tasks/events", requireAuth, requireUsername, streamAssignedTasks);
export default router;
