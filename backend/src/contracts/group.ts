import { z } from "zod";

export const createGroupSchema = z
  .object({
    name: z.string().trim().min(1, "Group name is required"),
    description: z.string().trim().max(2000).default(""),
  })
  .strict();

export const groupResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string(),
  hostId: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const groupSummarySchema = groupResponseSchema.extend({
  role: z.enum(["HOST", "WORKER"]),
  joinedAt: z.iso.datetime(),
  memberCount: z.number().int().nonnegative(),
  openTaskCount: z.number().int().nonnegative(),
  members: z.array(z.object({
    id: z.uuid(), username: z.string().nullable(), displayName: z.string(), avatarUrl: z.string().nullable(),
  })),
  stats: z.object({
    total: z.number().int().nonnegative(),
    done: z.number().int().nonnegative(),
    inProgress: z.number().int().nonnegative(),
    overdue: z.number().int().nonnegative(),
    nextOverdueDeadline: z.iso.datetime({ offset: true }).nullable(),
    dueToday: z.number().int().nonnegative(),
    doneToday: z.number().int().nonnegative(),
  }),
});

export type CreateGroupRequest = z.infer<typeof createGroupSchema>;
export type GroupResponse = z.infer<typeof groupResponseSchema>;
