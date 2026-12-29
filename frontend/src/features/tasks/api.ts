import {
  PersonalViewMode,
  SubtaskItem,
  TaskFormPayload,
  TaskImportance,
  TaskItem,
  TaskStatus,
} from "./types";
type BackendStatus = "TODO" | "IN_PROGRESS" | "DONE";
type BackendTask = {
  id: string;
  title: string;
  description: string | null;
  status: BackendStatus;
  importance: "NORMAL" | "IMPORTANT";
  deadline: string | null;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  subtasks: { id: string; title: string; status: BackendStatus }[];
};
type Envelope<T> = { status: number; message: string; data: T | null };
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: "include",
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (response.status === 204) return undefined as T;
  let body: Envelope<T> | null = null;
  try {
    body = (await response.json()) as Envelope<T>;
  } catch {
    throw new Error(
      `Request failed (HTTP ${response.status} ${response.statusText || "Error"}).`,
    );
  }
  if (!response.ok || !body || body.data === null)
    throw new Error(body?.message || `HTTP ${response.status}`);
  return body.data;
}
function vietnamParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (name: string) =>
    parts.find((x) => x.type === name)?.value ?? "";
  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    time: `${part("hour")}:${part("minute")}`,
  };
}
export function getTodayDateString() {
  return vietnamParts(new Date()).date;
}
export function getRelativeDateString(offsetDays: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return vietnamParts(d).date;
}
export function formatHeroDateHeading() {
  return new Date().toLocaleDateString("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}
export function evaluateTaskTiming(
  date: string | null,
  time: string | null,
  status: TaskStatus,
) {
  const now = new Date();
  const deadline = date
    ? new Date(`${date}T${time ?? "23:59"}:00+07:00`)
    : null;
  return {
    dueLabel: date ? `${date}${time ? `, ${time}` : ""}` : "No deadline",
    isOverdue:
      status !== "completed" &&
      !!deadline &&
      deadline.getTime() < now.getTime(),
  };
}
export function toBackendStatus(status: TaskStatus): BackendStatus {
  return status === "completed"
    ? "DONE"
    : status === "in_progress"
      ? "IN_PROGRESS"
      : "TODO";
}
function fromStatus(status: BackendStatus): TaskStatus {
  return status === "DONE"
    ? "completed"
    : status === "IN_PROGRESS"
      ? "in_progress"
      : "todo";
}
export function mapTask(raw: BackendTask): TaskItem {
  const parts = raw.deadline ? vietnamParts(new Date(raw.deadline)) : null;
  const status = fromStatus(raw.status);
  const timing = evaluateTaskTiming(
    parts?.date ?? null,
    parts?.time ?? null,
    status,
  );
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description ?? undefined,
    status,
    importance: raw.importance === "IMPORTANT" ? "important" : "normal",
    dueDate: parts?.date ?? null,
    dueTime: parts?.time ?? null,
    ...timing,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    subtasks: raw.subtasks.map((s) => ({
      id: s.id,
      title: s.title,
      completed: s.status === "DONE",
      status: fromStatus(s.status),
    })),
  };
}
function deadline(
  date: string | null | undefined,
  time: string | null | undefined,
) {
  return date ? `${date}T${time || "23:59"}:00+07:00` : null;
}
function subtasks(items: SubtaskItem[]) {
  return items.map((s) => ({
    ...(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      s.id,
    )
      ? { id: s.id }
      : {}),
    title: s.title,
    status: s.completed
      ? "DONE"
      : s.status === "in_progress"
        ? "IN_PROGRESS"
        : "TODO",
  }));
}
export async function fetchPersonalTasks() {
  return (await request<BackendTask[]>("/api/tasks")).map(mapTask);
}
export async function createPersonalTask(payload: TaskFormPayload) {
  return mapTask(
    await request<BackendTask>("/api/tasks", {
      method: "POST",
      body: JSON.stringify({
        title: payload.title,
        description: payload.description ?? null,
        importance: payload.importance.toUpperCase(),
        deadline: deadline(payload.dueDate, payload.dueTime),
        subtasks: subtasks(payload.subtasks),
      }),
    }),
  );
}
export async function patchPersonalTask(
  taskId: string,
  updates: {
    title?: string;
    description?: string | null;
    status?: BackendStatus;
    dueDate?: string | null;
    dueTime?: string | null;
  },
  meta?: {
    importance: TaskImportance;
    dueTime?: string | null;
    subtasks?: SubtaskItem[];
  },
) {
  const body: Record<string, unknown> = {};
  if (updates.title !== undefined) body.title = updates.title;
  if (updates.description !== undefined) body.description = updates.description;
  if (updates.status !== undefined) body.status = updates.status;
  if (updates.dueDate !== undefined)
    body.deadline = deadline(updates.dueDate, updates.dueTime);
  if (meta) {
    body.importance = meta.importance.toUpperCase();
    if (meta.subtasks !== undefined) body.subtasks = subtasks(meta.subtasks);
  }
  return mapTask(
    await request<BackendTask>(`/api/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  );
}
export async function deletePersonalTask(id: string) {
  await request<void>(`/api/tasks/${id}`, { method: "DELETE" });
}
export async function getSavedViewMode(): Promise<PersonalViewMode> {
  const data = await request<{ user: { personalView: "IMPORTANCE" | "TIME" } }>(
    "/api/auth/me",
  );
  return data.user.personalView === "TIME" ? "time" : "importance";
}
export async function saveViewMode(mode: PersonalViewMode): Promise<void> {
  await request("/api/tasks/personal-view", {
    method: "PATCH",
    body: JSON.stringify({ personalView: mode.toUpperCase() }),
  });
}
