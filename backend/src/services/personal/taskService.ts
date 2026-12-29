import {
  createTaskSchema,
  updateTaskSchema,
  idParamsSchema,
  updatePersonalViewSchema,
} from "../../contracts/task";
import { validate } from "../../utils/validate";
import * as repo from "../../repo/taskRepo";
export const createTaskForUser = (userId: string, body: unknown) =>
  repo.insertTask(userId, validate(createTaskSchema, body));
export const getTasksForUser = (userId: string) => repo.listTasks(userId);
export const getTaskByIdForUser = (id: unknown, userId: string) =>
  repo.findTask(validate(idParamsSchema, { id }).id, userId);
export const patchTaskForUser = (id: unknown, userId: string, body: unknown) =>
  repo.updateTask(
    validate(idParamsSchema, { id }).id,
    userId,
    validate(updateTaskSchema, body),
  );
export const deleteTaskByIdForUser = (id: unknown, userId: string) =>
  repo.deleteTask(validate(idParamsSchema, { id }).id, userId);
export const updatePersonalView = (userId: string, body: unknown) =>
  repo.updateView(
    userId,
    validate(updatePersonalViewSchema, body).personalView,
  );
