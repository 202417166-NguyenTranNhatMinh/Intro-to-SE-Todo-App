import { Response } from "express";
import { groupResponseSchema } from "../contracts/group";
import { AuthenticatedRequest } from "../middlewares/requireAuth";
import { createGroupForUser } from "../services/groupService";
import { sendSuccess } from "../utils/response";

export async function createGroup(req: AuthenticatedRequest, res: Response) {
  const group = await createGroupForUser(req.userId!, req.body);
  return sendSuccess(res, group, "Group created", 201, groupResponseSchema);
}
