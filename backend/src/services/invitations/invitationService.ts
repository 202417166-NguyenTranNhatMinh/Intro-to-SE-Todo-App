import crypto from "node:crypto";
import {
  createInvitationSchema,
  groupIdParamsSchema,
  invitationTokenParamsSchema,
  invitationActionSchema,
} from "../../contracts/invitation";
import * as repo from "../../repo/invitationRepo";
import { sendInvitationEmail } from "./invitationEmail";
import { AppError } from "../../utils/AppError";
import { validate } from "../../utils/validate";

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function getPendingInvitationCount(userId: string) {
  return { count: await repo.countPendingInvitationsForUser(userId) };
}

export async function createInvitationForGroup(
  hostId: string,
  groupId: unknown,
  body: unknown,
) {
  const params = validate(groupIdParamsSchema, { groupId });
  const { username } = validate(createInvitationSchema, body);
  return repo.withInvitationTransaction(async (client) => {
    const group = await repo.lockGroup(client, params.groupId);
    if (!group) throw AppError.notFound("Group not found");
    if (group.hostId !== hostId)
      throw AppError.forbidden("Only the host can invite members");
    const recipient = await repo.findInvitee(client, username);
    if (!recipient) throw AppError.notFound("Username not found");
    if (await repo.isMember(client, group.id, recipient.id))
      throw AppError.conflict("User is already a group member");
    await repo.expirePending(client, group.id, recipient.id);
    if (await repo.hasPending(client, group.id, recipient.id))
      throw AppError.conflict(
        "Invitation already sent and awaiting a response",
      );
    const token = crypto.randomBytes(32).toString("hex");
    const invitation = await repo.insertInvitation(
      client,
      group.id,
      recipient.id,
      hashToken(token),
    );
    await sendInvitationEmail({
      recipientEmail: recipient.email,
      groupName: group.name,
      hostUsername: group.hostUsername,
      memberCount: await repo.countMembers(client, group.id),
      invitationId: invitation.id,
      token,
    });
    return {
      id: invitation.id,
      status: "PENDING" as const,
      expiresAt: invitation.expiresAt.toISOString(),
    };
  });
}

export async function respondToGroupInvitation(
  userId: string,
  token: unknown,
  body: unknown,
) {
  const params = validate(invitationTokenParamsSchema, { token });
  const { action } = validate(invitationActionSchema, body);
  return repo.withInvitationTransaction(async (client) => {
    const invitation = await repo.lockInvitation(
      client,
      hashToken(params.token),
    );
    if (!invitation) throw AppError.notFound("Invitation not found");
    if (invitation.invitedUserId !== userId)
      throw AppError.forbidden("This invitation belongs to another account");
    const nextStatus = action === "accept" ? "ACCEPTED" : "REJECTED";
    if (invitation.status === nextStatus) {
      if (
        nextStatus === "ACCEPTED" &&
        !(await repo.isMember(client, invitation.groupId, userId))
      )
        throw AppError.conflict("Invitation has already been used");
      return {
        groupId: invitation.groupId,
        groupName: invitation.groupName,
        status: nextStatus,
      };
    }
    if (invitation.status !== "PENDING")
      throw AppError.conflict(
        "Invitation has already been answered or expired",
      );
    if (invitation.expired) throw AppError.conflict("Invitation has expired");
    if (nextStatus === "ACCEPTED")
      await repo.addMember(client, invitation.groupId, userId);
    await repo.respondToInvitation(client, invitation.id, nextStatus);
    return {
      groupId: invitation.groupId,
      groupName: invitation.groupName,
      status: nextStatus,
    };
  });
}
