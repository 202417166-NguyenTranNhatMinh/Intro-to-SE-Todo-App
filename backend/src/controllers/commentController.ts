import { publishGroupEvent } from "../services/groups/groupEventService";
import { Response } from "express";
import { z } from "zod";
import { groupTaskParamsSchema } from "../contracts/groupTask";
import { commentResponseSchema, createCommentSchema } from "../contracts/comment";
import { AuthenticatedRequest } from "../middlewares/requireAuth";
import { createTaskComment, listTaskComments } from "../services/groups/commentService";
import { sendSuccess } from "../utils/response";
import { validate } from "../utils/validate";

export async function listComments(req: AuthenticatedRequest, res: Response) {
  const { groupId, taskId } = validate(groupTaskParamsSchema, req.params);
  validate(z.object({}).strict(), req.query);
  const comments = await listTaskComments(req.userId!, groupId, taskId);
  return sendSuccess(res, comments, "Success", 200, z.array(commentResponseSchema));
}

export async function createComment(req: AuthenticatedRequest, res: Response) {
  const { groupId, taskId } = validate(groupTaskParamsSchema, req.params);
  const { content } = validate(createCommentSchema, req.body);
  const comment = await createTaskComment(req.userId!, groupId, taskId, content);
  publishGroupEvent({ type: "comment.created", groupId, taskId });
  return sendSuccess(res, comment, "Comment created", 201, commentResponseSchema);
}
