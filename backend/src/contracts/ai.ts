import { z } from "zod";

// ==================================================
// 1. COMMON VALIDATION
// ==================================================

const aiTaskTitleSchema = z
  .string()
  .trim()
  .min(1, "Task title is required");

const aiSubtaskTitleSchema = z
  .string()
  .trim()
  .min(1, "Subtask title is required");

// Deadlines must include a timezone offset.
const aiDeadlineSchema = z.iso
  .datetime({ offset: true })
  .refine(
    (value) => !Number.isNaN(Date.parse(value)),
    "Invalid deadline",
  );

// ==================================================
// 2. ROUTE PARAMS
// ==================================================

export const aiGroupParamsSchema = z
  .object({
    groupId: z.uuid(),
  })
  .strict();

// ==================================================
// 3. CREATE AI DRAFT FROM TEXT
// POST /api/groups/:groupId/ai/draft
// Host only
// ==================================================

// File uploads will be handled separately as
// multipart/form-data by the upload middleware.

export const createAiDraftTextSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, "Text content is required"),
  })
  .strict();

// ==================================================
// 4. AI DRAFT RESPONSE
// ==================================================

// AI must not suggest an assignee.

export const aiDraftSubtaskSchema = z
  .object({
    title: aiSubtaskTitleSchema,
  })
  .strict();

export const aiDraftTaskSchema = z
  .object({
    title: aiTaskTitleSchema,
    description: z.string().nullable(),
    deadline: aiDeadlineSchema.nullable(),
    subtasks: z.array(aiDraftSubtaskSchema),
  })
  .strict();

export const aiDraftResponseSchema = z
  .object({
    tasks: z.array(aiDraftTaskSchema),
  })
  .strict();

// ==================================================
// 5. CONFIRM AI DRAFT
// POST /api/groups/:groupId/ai/confirm
// Host only
// ==================================================

// Host can edit, add, or remove tasks and subtasks.
// Assignees are selected by Host, never by AI.

export const aiConfirmTaskSchema = z
  .object({
    title: aiTaskTitleSchema,

    description: z.string().nullable().optional(),

    deadline: aiDeadlineSchema.nullable().optional(),

    assigneeId: z.uuid().nullable().optional(),

    subtasks: z.array(aiDraftSubtaskSchema).default([]),
  })
  .strict();

export const confirmAiDraftSchema = z
  .object({
    tasks: z.array(aiConfirmTaskSchema).min(1),
  })
  .strict();

// ==================================================
// 6. TYPESCRIPT TYPES
// ==================================================

export type CreateAiDraftTextRequest = z.infer<
  typeof createAiDraftTextSchema
>;

export type AiDraftSubtask = z.infer<
  typeof aiDraftSubtaskSchema
>;

export type AiDraftTask = z.infer<
  typeof aiDraftTaskSchema
>;

export type AiDraftResponse = z.infer<
  typeof aiDraftResponseSchema
>;

export type AiConfirmTask = z.infer<
  typeof aiConfirmTaskSchema
>;

export type ConfirmAiDraftRequest = z.infer<
  typeof confirmAiDraftSchema
>;
