import { Response } from "express";
import { AuthenticatedRequest } from "../middlewares/requireAuth";
import {
  invitationCreatedSchema,
  invitationResponseSchema,
  pendingInvitationCountSchema,
} from "../contracts/invitation";
import {
  createInvitationForGroup,
  respondToGroupInvitation,
  getPendingInvitationCount,
} from "../services/invitations/invitationService";
import { sendSuccess } from "../utils/response";
export async function countPendingInvitations(req: AuthenticatedRequest, res: Response) {
  return sendSuccess(res, await getPendingInvitationCount(req.userId!), "Success", 200, pendingInvitationCountSchema);
}

export async function createInvitation(
  req: AuthenticatedRequest,
  res: Response,
) {
  const result = await createInvitationForGroup(
    req.userId!,
    req.params.groupId,
    req.body,
  );
  return sendSuccess(
    res,
    result,
    "Invitation sent",
    201,
    invitationCreatedSchema,
  );
}
export async function respondToInvitation(
  req: AuthenticatedRequest,
  res: Response,
) {
  const result = await respondToGroupInvitation(
    req.userId!,
    req.params.token,
    req.body,
  );
  return sendSuccess(
    res,
    result,
    "Invitation processed",
    200,
    invitationResponseSchema,
  );
}
