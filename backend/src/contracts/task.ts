import { z } from "zod";
export const taskStatusSchema = z.enum(["TODO", "IN_PROGRESS", "DONE"]);
export const importanceSchema = z.enum(["NORMAL", "IMPORTANT"]);
export const personalViewSchema = z.enum(["IMPORTANCE", "TIME"]);
const title = z.string().trim().min(1, "Task title is required");
// An offset is mandatory so the API never depends on the server timezone.
const deadline = z.iso
  .datetime({ offset: true })
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid deadline");
export const subtaskInputSchema = z
  .object({
    id: z.uuid().optional(),
    title,
    status: taskStatusSchema.default("TODO"),
  })
  .strict();
export const createTaskSchema = z
  .object({
    title,
    description: z.string().nullable().optional(),
    importance: importanceSchema.default("NORMAL"),
    deadline: deadline.nullable().optional(),
    subtasks: z.array(subtaskInputSchema).default([]),
  })
  .strict();
export const updateTaskSchema = z
  .object({
    title: title.optional(),
    description: z.string().nullable().optional(),
    status: taskStatusSchema.optional(),
    importance: importanceSchema.optional(),
    deadline: deadline.nullable().optional(),
    subtasks: z.array(subtaskInputSchema).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "No fields to update");
export const idParamsSchema = z.object({ id: z.uuid() });
export const updatePersonalViewSchema = z
  .object({ personalView: personalViewSchema })
  .strict();
export const subtaskResponseSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  status: taskStatusSchema,
});
export const taskResponseSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  status: taskStatusSchema,
  importance: importanceSchema,
  deadline: z.string().nullable(),
  isOverdue: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  subtasks: z.array(subtaskResponseSchema),
});
export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type CreateTaskRequest = z.infer<typeof createTaskSchema>;
export type UpdateTaskRequest = z.infer<typeof updateTaskSchema>;
export type TaskResponse = z.infer<typeof taskResponseSchema>;
export type PersonalView = z.infer<typeof personalViewSchema>;
