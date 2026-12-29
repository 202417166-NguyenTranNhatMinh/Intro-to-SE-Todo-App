import { Response } from "express";
import { groupResponseSchema, groupSummarySchema } from "../contracts/group";
import { z } from "zod";
import { AuthenticatedRequest } from "../middlewares/requireAuth";
import { createGroupForUser, getGroupsForUser } from "../services/groups/groupService";
import { sendSuccess } from "../utils/response";

export async function createGroup(req: AuthenticatedRequest, res: Response) {
  const group = await createGroupForUser(req.userId!, req.body);
  return sendSuccess(res, group, "Group created", 201, groupResponseSchema);
}

export async function listGroups(req: AuthenticatedRequest, res: Response) {
  return sendSuccess(res, await getGroupsForUser(req.userId!), "Success", 200, z.array(groupSummarySchema));
}
