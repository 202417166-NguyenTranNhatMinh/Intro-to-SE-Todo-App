
import { Router } from "express";

import { requireAuth } from "../middlewares/requireAuth";
import { requireUsername } from "../middlewares/requireUsername";

import {
  createGroupTask,
  listGroupTasks,
  getGroupTaskById,
  updateGroupTask,
  updateGroupTaskStatus,
  deleteGroupTask,
} from "../controllers/groupTaskController";

const router = Router();

// All Group Task endpoints require authentication
// and an existing username.
router.use(requireAuth, requireUsername);

// 1. Get group tasks (Host and Worker)
router.get("/:groupId/tasks", listGroupTasks);

// 2. Create a group task (Host only)
router.post("/:groupId/tasks", createGroupTask);

// 3. Get group task details (Host and Worker)
router.get("/:groupId/tasks/:taskId", getGroupTaskById);

// 4. Update group task information (Host only)
router.patch("/:groupId/tasks/:taskId", updateGroupTask);

// 5. Update group task status (Host and Worker)
router.patch(
  "/:groupId/tasks/:taskId/status",
  updateGroupTaskStatus,
);

// 6. Delete a group task (Host only)
router.delete("/:groupId/tasks/:taskId", deleteGroupTask);

export default router;
