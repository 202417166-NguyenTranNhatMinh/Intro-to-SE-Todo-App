import { notifyAssignees, publishGroupEvent } from "../services/groups/groupEventService";
import { Response } from "express";
import { z } from "zod";
import * as repo from "../repo/groupSubtaskRepo";
import { groupIdParamsSchema, groupTaskParamsSchema, groupSubtaskParamsSchema, groupMembersQuerySchema, groupMemberSchema, groupSubtaskCreateSchema, groupSubtaskUpdateSchema, groupSubtaskResponseSchema } from "../contracts/groupTask";
import { AuthenticatedRequest } from "../middlewares/requireAuth";
import { getGroupMembersForUser, requireGroupAccess } from "../services/groups/groupTaskService";
import { AppError } from "../utils/AppError";
import { sendSuccess } from "../utils/response";
import { validate } from "../utils/validate";

export async function listMembers(req: AuthenticatedRequest, res: Response) {
  const { groupId } = validate(groupIdParamsSchema, req.params);
  validate(groupMembersQuerySchema, req.query);
  const members = await getGroupMembersForUser(req.userId!, groupId);
  return sendSuccess(res, members, "Success", 200, z.array(groupMemberSchema));
}

async function taskAccess(req: AuthenticatedRequest) {
  const { groupId, taskId } = validate(groupTaskParamsSchema, req.params);
  await requireGroupAccess(req.userId!, groupId);
  if (!(await repo.groupTaskExists(groupId, taskId))) throw AppError.notFound("Group task not found");
  return { groupId, taskId };
}

export async function listSubtasks(req: AuthenticatedRequest, res: Response) {
  const { taskId } = await taskAccess(req);
  const subtasks = await repo.selectSubtasks(taskId);
  return sendSuccess(res, subtasks, "Success", 200, z.array(groupSubtaskResponseSchema));
}

export async function createSubtask(req: AuthenticatedRequest, res: Response) {
  const { groupId, taskId } = await taskAccess(req);
  const { title } = validate(groupSubtaskCreateSchema, req.body);
  const result = await repo.insertSubtask(groupId, taskId, title);
  if (!result) throw AppError.notFound("Group task not found");
  const { assigneeId, ...subtask } = result;
  notifyAssignees(assigneeId);
  publishGroupEvent({ type: "task.changed", groupId, taskId });
  return sendSuccess(res, subtask, "Subtask created", 201, groupSubtaskResponseSchema);
}

export async function getSubtask(req: AuthenticatedRequest, res: Response) {
  const { groupId, taskId, subtaskId } = validate(groupSubtaskParamsSchema, req.params);
  await requireGroupAccess(req.userId!, groupId);
  const subtask = await repo.selectSubtask(groupId, taskId, subtaskId);
  if (!subtask) throw AppError.notFound("Subtask not found");
  return sendSuccess(res, subtask, "Success", 200, groupSubtaskResponseSchema);
}

export async function updateSubtask(req: AuthenticatedRequest, res: Response) {
  const { groupId, taskId, subtaskId } = validate(groupSubtaskParamsSchema, req.params);
  await requireGroupAccess(req.userId!, groupId);
  const data = validate(groupSubtaskUpdateSchema, req.body);
  const result = await repo.updateSubtaskRecord(groupId, taskId, subtaskId, data);
  if (!result) {
    const latest = await repo.selectSubtask(groupId, taskId, subtaskId);
    if (!latest) throw AppError.notFound("Subtask not found");
    if (latest.title === data.title && (data.status === undefined || data.status === latest.status)) {
      return sendSuccess(res, latest, "Subtask already up to date", 200, groupSubtaskResponseSchema);
    }
    throw AppError.conflict("The subtask title changed while you were editing.");
  }
  const { assigneeId, ...subtask } = result;
  notifyAssignees(assigneeId);
  publishGroupEvent({ type: "task.changed", groupId, taskId });
  return sendSuccess(res, subtask, "Subtask updated", 200, groupSubtaskResponseSchema);
}

export async function deleteSubtask(req: AuthenticatedRequest, res: Response) {
  const { groupId, taskId, subtaskId } = validate(groupSubtaskParamsSchema, req.params);
  await requireGroupAccess(req.userId!, groupId);
  const deleted = await repo.deleteSubtaskRecord(groupId, taskId, subtaskId);
  if (!deleted) throw AppError.notFound("Subtask not found");
  publishGroupEvent({ type: "task.changed", groupId, taskId });
  notifyAssignees(deleted.assigneeId);
  return res.status(204).send();
}
