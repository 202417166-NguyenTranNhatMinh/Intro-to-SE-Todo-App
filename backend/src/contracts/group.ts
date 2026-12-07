import { z } from "zod";

export const createGroupSchema = z
  .object({
    name: z.string().trim().min(1, "Group name is required"),
  })
  .strict();

export const groupResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  hostId: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type CreateGroupRequest = z.infer<typeof createGroupSchema>;
export type GroupResponse = z.infer<typeof groupResponseSchema>;
