import { AppError } from "../../utils/AppError";
import { groupTaskExists } from "../../repo/groupSubtaskRepo";
import * as comments from "../../repo/commentRepo";
import { requireGroupAccess } from "./groupTaskService";

async function requireTaskAccess(userId: string, groupId: string, taskId: string) {
  await requireGroupAccess(userId, groupId);
  if (!(await groupTaskExists(groupId, taskId))) {
    throw AppError.notFound("Group task not found");
  }
}

export async function listTaskComments(userId: string, groupId: string, taskId: string) {
  await requireTaskAccess(userId, groupId, taskId);
  return comments.listComments(groupId, taskId);
}

export async function createTaskComment(
  userId: string,
  groupId: string,
  taskId: string,
  content: string,
) {
  await requireTaskAccess(userId, groupId, taskId);
  const comment = await comments.insertComment(groupId, taskId, userId, content);
  if (!comment) throw AppError.notFound("Group task not found");
  return comment;
}
