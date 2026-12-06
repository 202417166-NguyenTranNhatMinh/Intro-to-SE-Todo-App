import { Router } from "express";

import {
  createTask,
  getTasks,
  getTaskById,
  patchTask,
  deleteTask,
  patchPersonalView,
} from "../controllers/taskController";

import { requireAuth } from "../middlewares/requireAuth";
import { requireUsername } from "../middlewares/requireUsername";

const router = Router();
router.use(requireAuth, requireUsername);

// 1. Tạo Task mới
router.post("/", createTask);

// 2. Lấy danh sách Task
router.get("/", getTasks);

router.patch("/personal-view", patchPersonalView);

// 3. Lấy chi tiết Task theo ID
router.get("/:id", getTaskById);

// 4. Cập nhật Task theo ID
router.patch("/:id", patchTask);

// 5. Xóa Task theo ID
router.delete("/:id", deleteTask);

export default router;
