import { z } from "zod";
import { usernameSchema } from "./auth";

export const createInvitationSchema = z
  .object({ username: usernameSchema })
  .strict();
export const groupIdParamsSchema = z.object({ groupId: z.uuid() }).strict();
export const invitationTokenParamsSchema = z
  .object({ token: z.string().regex(/^[a-f0-9]{64}$/) })
  .strict();
export const invitationActionSchema = z
  .object({ action: z.enum(["accept", "reject"]) })
  .strict();
export const invitationCreatedSchema = z.object({
  id: z.uuid(),
  status: z.literal("PENDING"),
  expiresAt: z.iso.datetime(),
});
export const invitationResponseSchema = z.object({
  groupId: z.uuid(),
  groupName: z.string(),
  status: z.enum(["ACCEPTED", "REJECTED"]),
});
export const pendingInvitationCountSchema = z.object({ count: z.number().int().nonnegative() });
export type CreateInvitationRequest = z.infer<typeof createInvitationSchema>;
