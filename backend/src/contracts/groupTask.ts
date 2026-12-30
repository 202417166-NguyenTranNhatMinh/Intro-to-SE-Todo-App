
import { z } from "zod";
import { taskStatusSchema } from "./task";
import { usernameSchema } from "./auth";

// ==================================================
// 1. COMMON VALIDATION
// ==================================================

const groupTaskTitleSchema = z
  .string()
  .trim()
  .min(1, "Task title is required");

// Deadline must include a timezone offset.
const groupTaskDeadlineSchema = z.iso
  .datetime({ offset: true })
  .refine(
    (value) => !Number.isNaN(Date.parse(value)),
    "Invalid deadline",
  );

// ==================================================
// 2. ROUTE PARAMS
// ==================================================

// GET/POST /api/groups/:groupId/tasks
export const groupIdParamsSchema = z
  .object({
    groupId: z.uuid(),
  })
  .strict();

// Routes with both groupId and taskId
export const groupTaskParamsSchema = z
  .object({
    groupId: z.uuid(),
    taskId: z.uuid(),
  })
  .strict();

// ==================================================
// 3. CREATE GROUP TASK
// POST /api/groups/:groupId/tasks
// Host only
// ==================================================

export const createGroupTaskSchema = z
  .object({
    title: groupTaskTitleSchema,

    description: z.string().nullable().optional(),

    deadline: groupTaskDeadlineSchema
      .nullable()
      .optional(),

    assigneeId: z.uuid().nullable().optional(),
    assigneeUsername: usernameSchema.nullable().optional(),
  })
  .strict().refine((value) => !("assigneeId" in value && "assigneeUsername" in value), "Choose one assignee identifier");

// ==================================================
// 4. UPDATE GROUP TASK
// PATCH /api/groups/:groupId/tasks/:taskId
// Host only
// ==================================================

export const updateGroupTaskSchema = z
  .object({
    title: groupTaskTitleSchema.optional(),

    description: z.string().nullable().optional(),

    deadline: groupTaskDeadlineSchema
      .nullable()
      .optional(),

    assigneeId: z.uuid().nullable().optional(),
    assigneeUsername: usernameSchema.nullable().optional(),
  })
  .strict()
  .refine((value) => !("assigneeId" in value && "assigneeUsername" in value), "Choose one assignee identifier")
  .refine(
    (value) => Object.keys(value).length > 0,
    "No fields to update",
  );

// ==================================================
// 5. UPDATE GROUP TASK STATUS
// PATCH /api/groups/:groupId/tasks/:taskId/status
// Host and Worker
// ==================================================

export const updateGroupTaskStatusSchema = z
  .object({
    status: taskStatusSchema,
  })
  .strict();

// ==================================================
// 6. LIST GROUP TASKS
// GET /api/groups/:groupId/tasks
// Host and Worker
// ==================================================

export const listGroupTasksQuerySchema = z
  .object({
    status: taskStatusSchema.optional(),

    assigneeId: z
      .union([
        z.uuid(),
        z.literal("unassigned"),
      ])
      .optional(),
    assigneeUsername: z.union([usernameSchema, z.literal("unassigned")]).optional(),

    page: z.coerce.number()
      .int()
      .min(1)
      .default(1),

    limit: z.coerce.number()
      .int()
      .min(1)
      .max(100)
      .default(20),
  })
  .strict();

// ==================================================
// 7. RESPONSE SCHEMAS
// ==================================================

export const groupTaskAssigneeSchema = z.object({
  id: z.uuid(),
  username: usernameSchema,
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
});

export const groupMemberSchema = z.object({
  id: z.uuid(), username: usernameSchema, displayName: z.string(),
  avatarUrl: z.string().nullable(), role: z.enum(["HOST", "WORKER"]),
});
export const groupMembersQuerySchema = z.object({}).strict();
export const groupSubtaskParamsSchema = groupTaskParamsSchema.extend({ subtaskId: z.uuid() });
export const groupSubtaskCreateSchema = z.object({ title: groupTaskTitleSchema }).strict();
export const groupSubtaskUpdateSchema = z.object({ titleVersion: z.number().int().positive().optional(), title: groupTaskTitleSchema.optional(), status: taskStatusSchema.optional() }).strict()
  .refine(({ title, titleVersion, status }) =>
    title !== undefined ? titleVersion !== undefined : status !== undefined && titleVersion === undefined,
    "Provide titleVersion when editing a title.");
export const groupSubtaskResponseSchema = z.object({ id: z.uuid(), title: z.string(), titleVersion: z.number().int(), status: taskStatusSchema });

export const groupTaskResponseSchema = z.object({
  id: z.uuid(),
  groupId: z.uuid(),

  title: z.string(),
  description: z.string().nullable(),

  status: taskStatusSchema,

  deadline: z.string().nullable(),
  isOverdue: z.boolean(),

  assignee: groupTaskAssigneeSchema.nullable(),
  subtasks: z.array(groupSubtaskResponseSchema),

  createdAt: z.string(),
  updatedAt: z.string(),
});

export const groupTaskListResponseSchema = z.object({
  items: z.array(groupTaskResponseSchema),

  pagination: z.object({
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    total: z.number().int().min(0),
  }),
});

// ==================================================
// 8. TYPESCRIPT TYPES
// ==================================================

export type CreateGroupTaskRequest = z.infer<
  typeof createGroupTaskSchema
>;

export type UpdateGroupTaskRequest = z.infer<
  typeof updateGroupTaskSchema
>;

export type UpdateGroupTaskStatusRequest = z.infer<
  typeof updateGroupTaskStatusSchema
>;

export type ListGroupTasksQuery = z.infer<
  typeof listGroupTasksQuerySchema
>;

export type GroupTaskResponse = z.infer<
  typeof groupTaskResponseSchema
>;

export type GroupTaskListResponse = z.infer<
  typeof groupTaskListResponseSchema
>;

export const assignedQuerySchema = z.object({
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).max(100000000).default(1),
}).strict().refine(q => !q.startDate || !q.endDate || q.startDate <= q.endDate, "Invalid date range");
export type AssignedQuery = z.infer<typeof assignedQuerySchema>;
