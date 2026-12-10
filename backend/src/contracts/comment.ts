import { z } from "zod";

export const createCommentSchema = z.object({
  content: z.string().trim().min(1, "Comment cannot be empty"),
}).strict();

export const commentResponseSchema = z.object({
  id: z.uuid(),
  taskId: z.uuid(),
  content: z.string(),
  createdAt: z.iso.datetime(),
  author: z.object({
    id: z.uuid(),
    username: z.string().nullable(),
    displayName: z.string(),
    avatarUrl: z.string().nullable(),
  }),
});

export type CommentResponse = z.infer<typeof commentResponseSchema>;
