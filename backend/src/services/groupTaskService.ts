
import {
  CreateGroupTaskRequest,
  UpdateGroupTaskRequest,
  UpdateGroupTaskStatusRequest,
  ListGroupTasksQuery,
} from "../contracts/groupTask";

import {
  getUserGroupRole,
  isGroupAssignee,
  insertGroupTask,
  selectGroupTasks,
  selectGroupTaskById,
  updateGroupTaskFields,
  updateGroupTaskStatus,
  removeGroupTask,
} from "../repo/groupTaskRepo";

import { AppError } from "../utils/AppError";

// ==================================================
// 1. GROUP ACCESS AND PERMISSIONS
// ==================================================

async function requireGroupAccess(
  userId: string,
  groupId: string,
  hostOnly = false,
): Promise<void> {
  const role = await getUserGroupRole(groupId, userId);

  // Hide groups from users who are not members.
  if (!role) {
    throw AppError.notFound("Group not found");
  }

  if (hostOnly && role !== "HOST") {
    throw AppError.forbidden(
      "Only the group host can perform this action",
    );
  }
}

// ==================================================
// 2. ASSIGNEE VALIDATION
// ==================================================

async function validateAssignee(
  groupId: string,
  assigneeId: string | null | undefined,
): Promise<void> {
  // Null means unassigned.
  // Undefined means the field was not provided.
  if (assigneeId == null) {
    return;
  }

  const valid = await isGroupAssignee(
    groupId,
    assigneeId,
  );

  if (!valid) {
    throw AppError.badRequest(
      "Assignee must be the host or an accepted group member",
    );
  }
}

// ==================================================
// 3. LIST GROUP TASKS
// GET /api/groups/:groupId/tasks
// ==================================================

export async function listGroupTasksForUser(
  userId: string,
  groupId: string,
  query: ListGroupTasksQuery,
) {
  await requireGroupAccess(userId, groupId);

  return selectGroupTasks(groupId, query);
}

// ==================================================
// 4. CREATE GROUP TASK
// POST /api/groups/:groupId/tasks
// ==================================================

export async function createGroupTaskForUser(
  userId: string,
  groupId: string,
  data: CreateGroupTaskRequest,
) {
  await requireGroupAccess(userId, groupId, true);

  await validateAssignee(
    groupId,
    data.assigneeId,
  );

  return insertGroupTask(groupId, data);
}

// ==================================================
// 5. GET GROUP TASK BY ID
// GET /api/groups/:groupId/tasks/:taskId
// ==================================================

export async function getGroupTaskByIdForUser(
  userId: string,
  groupId: string,
  taskId: string,
) {
  await requireGroupAccess(userId, groupId);

  return selectGroupTaskById(groupId, taskId);
}

// ==================================================
// 6. UPDATE GROUP TASK INFORMATION
// PATCH /api/groups/:groupId/tasks/:taskId
// ==================================================

export async function updateGroupTaskForUser(
  userId: string,
  groupId: string,
  taskId: string,
  data: UpdateGroupTaskRequest,
) {
  await requireGroupAccess(userId, groupId, true);

  await validateAssignee(
    groupId,
    data.assigneeId,
  );

  return updateGroupTaskFields(
    groupId,
    taskId,
    data,
  );
}

// ==================================================
// 7. UPDATE GROUP TASK STATUS
// PATCH /api/groups/:groupId/tasks/:taskId/status
// ==================================================

export async function updateGroupTaskStatusForUser(
  userId: string,
  groupId: string,
  taskId: string,
  data: UpdateGroupTaskStatusRequest,
) {
  await requireGroupAccess(userId, groupId);

  return updateGroupTaskStatus(
    groupId,
    taskId,
    data.status,
  );
}

// ==================================================
// 8. DELETE GROUP TASK
// DELETE /api/groups/:groupId/tasks/:taskId
// ==================================================

export async function deleteGroupTaskForUser(
  userId: string,
  groupId: string,
  taskId: string,
) {
  await requireGroupAccess(userId, groupId, true);

  return removeGroupTask(groupId, taskId);
}
