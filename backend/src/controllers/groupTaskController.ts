import { publishGroupEvent } from "../services/groups/groupEventService";

import { Response } from "express";

import { AuthenticatedRequest } from "../middlewares/requireAuth";

import {
  assignedQuerySchema,
  groupIdParamsSchema,
  groupTaskParamsSchema,
  createGroupTaskSchema,
  updateGroupTaskSchema,
  updateGroupTaskStatusSchema,
  listGroupTasksQuerySchema,
  groupTaskResponseSchema,
  groupTaskListResponseSchema,
} from "../contracts/groupTask";

import {
  listAssignedTasksForUser,
  createGroupTaskForUser,
  listGroupTasksForUser,
  getGroupTaskByIdForUser,
  updateGroupTaskForUser,
  updateGroupTaskStatusForUser,
  deleteGroupTaskForUser,
} from "../services/groups/groupTaskService";

import { validate } from "../utils/validate";
import { AppError } from "../utils/AppError";
import { sendSuccess } from "../utils/response";

// ==================================================
// 1. LIST GROUP TASKS
// GET /api/groups/:groupId/tasks
// Host and Worker
// ==================================================

export async function listGroupTasks(
  req: AuthenticatedRequest,
  res: Response,
) {
  const { groupId } = validate(
    groupIdParamsSchema,
    req.params,
  );

  const query = validate(
    listGroupTasksQuerySchema,
    req.query,
  );

  const result = await listGroupTasksForUser(
    req.userId!,
    groupId,
    query,
  );

  return sendSuccess(
    res,
    result,
    "Success",
    200,
    groupTaskListResponseSchema,
  );
}

// ==================================================
// 2. CREATE GROUP TASK
// POST /api/groups/:groupId/tasks
// Host only
// ==================================================

export async function createGroupTask(
  req: AuthenticatedRequest,
  res: Response,
) {
  const { groupId } = validate(
    groupIdParamsSchema,
    req.params,
  );

  const data = validate(
    createGroupTaskSchema,
    req.body,
  );

  const task = await createGroupTaskForUser(
    req.userId!,
    groupId,
    data,
  );

  publishGroupEvent({ type: "task.changed", groupId, taskId: task.id });
  return sendSuccess(
    res,
    task,
    "Task created",
    201,
    groupTaskResponseSchema,
  );
}

// ==================================================
// 3. GET GROUP TASK BY ID
// GET /api/groups/:groupId/tasks/:taskId
// Host and Worker
// ==================================================

export async function getGroupTaskById(
  req: AuthenticatedRequest,
  res: Response,
) {
  const { groupId, taskId } = validate(
    groupTaskParamsSchema,
    req.params,
  );

  const task = await getGroupTaskByIdForUser(
    req.userId!,
    groupId,
    taskId,
  );

  if (!task) {
    throw AppError.notFound("Group task not found");
  }

  return sendSuccess(
    res,
    task,
    "Success",
    200,
    groupTaskResponseSchema,
  );
}

// ==================================================
// 4. UPDATE GROUP TASK
// PATCH /api/groups/:groupId/tasks/:taskId
// Host only
// ==================================================

export async function updateGroupTask(
  req: AuthenticatedRequest,
  res: Response,
) {
  const { groupId, taskId } = validate(
    groupTaskParamsSchema,
    req.params,
  );

  const data = validate(
    updateGroupTaskSchema,
    req.body,
  );

  const task = await updateGroupTaskForUser(
    req.userId!,
    groupId,
    taskId,
    data,
  );

  if (!task) {
    throw AppError.notFound("Group task not found");
  }

  publishGroupEvent({ type: "task.changed", groupId, taskId });
  return sendSuccess(
    res,
    task,
    "Task updated",
    200,
    groupTaskResponseSchema,
  );
}

// ==================================================
// 5. UPDATE GROUP TASK STATUS
// PATCH /api/groups/:groupId/tasks/:taskId/status
// Host and Worker
// ==================================================

export async function updateGroupTaskStatus(
  req: AuthenticatedRequest,
  res: Response,
) {
  const { groupId, taskId } = validate(
    groupTaskParamsSchema,
    req.params,
  );

  const data = validate(
    updateGroupTaskStatusSchema,
    req.body,
  );

  const task = await updateGroupTaskStatusForUser(
    req.userId!,
    groupId,
    taskId,
    data,
  );

  if (!task) {
    throw AppError.notFound("Group task not found");
  }

  publishGroupEvent({ type: "task.changed", groupId, taskId });
  return sendSuccess(
    res,
    task,
    "Task status updated",
    200,
    groupTaskResponseSchema,
  );
}

// ==================================================
// 6. DELETE GROUP TASK
// DELETE /api/groups/:groupId/tasks/:taskId
// Host only
// ==================================================

export async function deleteGroupTask(
  req: AuthenticatedRequest,
  res: Response,
) {
  const { groupId, taskId } = validate(
    groupTaskParamsSchema,
    req.params,
  );

  const deleted = await deleteGroupTaskForUser(
    req.userId!,
    groupId,
    taskId,
  );

  if (!deleted) {
    throw AppError.notFound("Group task not found");
  }

  publishGroupEvent({ type: "task.changed", groupId, taskId });
  return res.status(204).send();
}

export async function listAssignedTasks(req: AuthenticatedRequest, res: Response) {
  const query = validate(assignedQuerySchema, req.query);
  return sendSuccess(res, await listAssignedTasksForUser(req.userId!, query));
}
