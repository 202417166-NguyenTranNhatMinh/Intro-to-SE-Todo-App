
import { Router } from "express";

import { requireAuth } from "../middlewares/requireAuth";
import { requireUsername } from "../middlewares/requireUsername";
import { listMembers, listSubtasks, createSubtask, getSubtask, updateSubtask, deleteSubtask } from "../controllers/groupSubtaskController";
import { listComments, createComment } from "../controllers/commentController";

import {
  createGroupTask,
  listGroupTasks,
  getGroupTaskById,
  updateGroupTask,
  updateGroupTaskStatus,
  deleteGroupTask,
} from "../controllers/groupTaskController";

import { streamGroupEvents } from "../controllers/groupEventController";

const router = Router();

// All Group Task endpoints require authentication
// and an existing username.
router.use(requireAuth, requireUsername);
router.get("/:groupId/events", streamGroupEvents);
router.get("/:groupId/members", listMembers);
router.get("/:groupId/tasks/:taskId/comments", listComments);
router.post("/:groupId/tasks/:taskId/comments", createComment);
router.get("/:groupId/tasks/:taskId/subtasks", listSubtasks);
router.post("/:groupId/tasks/:taskId/subtasks", createSubtask);
router.get("/:groupId/tasks/:taskId/subtasks/:subtaskId", getSubtask);
router.patch("/:groupId/tasks/:taskId/subtasks/:subtaskId", updateSubtask);
router.delete("/:groupId/tasks/:taskId/subtasks/:subtaskId", deleteSubtask);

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
