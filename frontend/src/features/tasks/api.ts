import {
  PersonalViewMode,
  SubtaskItem,
  TaskFormPayload,
  TaskImportance,
  TaskItem,
  TaskStatus,
} from "./types";

interface BackendTask {
  id: string;
  userId?: string;
  user_id?: string;
  title: string;
  description?: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  dueDate?: string | null;
  due_date?: string | null;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

interface TaskUiMeta {
  importance: TaskImportance;
  dueTime?: string | null;
  subtasks?: SubtaskItem[];
}

const META_STORAGE_KEY = "pulseflow_personal_task_meta_v3";
const LOCAL_TASKS_STORAGE_KEY = "pulseflow_personal_local_tasks_v3";
const VIEW_MODE_STORAGE_KEY = "pulseflow_personal_view_mode_v3";

let useLocalFallback = false;

export function getSavedViewMode(): PersonalViewMode {
  try {
    const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return saved === "time" ? "time" : "importance";
  } catch {
    return "importance";
  }
}

export function saveViewMode(mode: PersonalViewMode): void {
  try {
    localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
  } catch {
    // Skip
  }
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getRelativeDateString(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatHeroDateHeading(): string {
  const now = new Date();
  return now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function formatDisplayDate(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts;
  return `${day}-${month}-${year}`;
}

function splitDateAndTime(
  rawDate?: string | null,
  metaTime?: string | null
): { datePart: string | null; timePart: string | null } {
  if (!rawDate) return { datePart: null, timePart: null };
  const datePart = rawDate.slice(0, 10);
  if (metaTime) {
    return { datePart, timePart: metaTime };
  }
  if (rawDate.length >= 16 && rawDate.includes("T")) {
    const extracted = rawDate.slice(11, 16);
    if (extracted !== "00:00" && extracted !== "23:59") {
      return { datePart, timePart: extracted };
    }
  }
  return { datePart, timePart: null };
}

function buildBackendDueDateValue(
  datePart: string | null,
  timePart: string | null
): string | null {
  if (!datePart) return null;
  return timePart ? `${datePart}T${timePart}:00` : datePart;
}

export function evaluateTaskTiming(
  datePart: string | null,
  timePart: string | null,
  status: TaskStatus
): {
  dueLabel: string;
  isOverdue: boolean;
} {
  const now = new Date();
  const todayStr = getTodayDateString();
  const yesterdayStr = getRelativeDateString(-1);
  const tomorrowStr = getRelativeDateString(1);
  const isDone = status === "completed";

  let dueLabel = "No deadline";
  let isOverdue = false;

  if (datePart) {
    let dayText = formatDisplayDate(datePart);
    if (datePart === todayStr) dayText = "Today";
    else if (datePart === yesterdayStr) dayText = "Yesterday";
    else if (datePart === tomorrowStr) dayText = "Tomorrow";

    dueLabel = timePart ? `${dayText}, ${timePart}` : dayText;

    if (!isDone) {
      if (timePart) {
        const [year, month, day] = datePart.split("-").map(Number);
        const [hour, minute] = timePart.split(":").map(Number);
        const deadlineDateTime = new Date(
          year,
          month - 1,
          day,
          hour,
          minute,
          59
        );
        isOverdue = now.getTime() > deadlineDateTime.getTime();
      } else {
        isOverdue = datePart < todayStr;
      }
    }
  }

  return { dueLabel, isOverdue };
}

function loadLocalTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_TASKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TaskItem[];
    return parsed.map((t) => {
      const timing = evaluateTaskTiming(
        t.dueDate ?? null,
        t.dueTime ?? null,
        t.status
      );
      return {
        ...t,
        dueLabel: timing.dueLabel,
        isOverdue: timing.isOverdue,
      };
    });
  } catch {
    return [];
  }
}

function saveLocalTasks(tasks: TaskItem[]): void {
  try {
    localStorage.setItem(LOCAL_TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Skip
  }
}

function loadAllUiMeta(): Record<string, TaskUiMeta> {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, TaskUiMeta>) : {};
  } catch {
    return {};
  }
}

export function saveTaskUiMeta(taskId: string, meta: TaskUiMeta): void {
  if (useLocalFallback) {
    const tasks = loadLocalTasks();
    const updated = tasks.map((t) => {
      if (t.id !== taskId) return t;
      const nextTime =
        meta.dueTime !== undefined ? meta.dueTime : t.dueTime ?? null;
      const timing = evaluateTaskTiming(t.dueDate ?? null, nextTime, t.status);
      return {
        ...t,
        importance: meta.importance,
        dueTime: nextTime,
        subtasks: meta.subtasks,
        dueLabel: timing.dueLabel,
        isOverdue: timing.isOverdue,
      };
    });
    saveLocalTasks(updated);
    return;
  }

  const all = loadAllUiMeta();
  const existing = all[taskId];
  all[taskId] = {
    importance: meta.importance,
    dueTime: meta.dueTime !== undefined ? meta.dueTime : existing?.dueTime ?? null,
    subtasks: meta.subtasks,
  };
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Skip
  }
}

export function removeTaskUiMeta(taskId: string): void {
  const all = loadAllUiMeta();
  if (all[taskId]) {
    delete all[taskId];
    try {
      localStorage.setItem(META_STORAGE_KEY, JSON.stringify(all));
    } catch {
      // Skip
    }
  }
}

export function toBackendStatus(
  status: TaskStatus
): "TODO" | "IN_PROGRESS" | "DONE" {
  if (status === "completed") return "DONE";
  if (status === "in_progress") return "IN_PROGRESS";
  return "TODO";
}

function fromBackendStatus(
  status: "TODO" | "IN_PROGRESS" | "DONE"
): TaskStatus {
  if (status === "DONE") return "completed";
  if (status === "IN_PROGRESS") return "in_progress";
  return "todo";
}

function mapBackendTaskToItem(raw: BackendTask): TaskItem {
  const allMeta = loadAllUiMeta();
  const meta = allMeta[raw.id];

  const { datePart, timePart } = splitDateAndTime(
    raw.dueDate ?? raw.due_date ?? null,
    meta?.dueTime ?? null
  );
  const status = fromBackendStatus(raw.status);
  const importance: TaskImportance = meta?.importance ?? "normal";
  const timing = evaluateTaskTiming(datePart, timePart, status);

  return {
    id: raw.id,
    title: raw.title,
    description: raw.description ?? undefined,
    status,
    importance,
    dueDate: datePart,
    dueTime: timePart,
    dueLabel: timing.dueLabel,
    isOverdue: timing.isOverdue,
    createdAt: raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? raw.updated_at ?? new Date().toISOString(),
    subtasks: meta?.subtasks,
  };
}

export async function fetchPersonalTasks(): Promise<TaskItem[]> {
  try {
    const response = await fetch("/api/tasks", {
      credentials: "include",
    });

    if (response.status === 401 || !response.ok) {
      useLocalFallback = true;
      return loadLocalTasks();
    }

    useLocalFallback = false;
    const data = (await response.json()) as BackendTask[];
    return data.map(mapBackendTaskToItem);
  } catch {
    useLocalFallback = true;
    return loadLocalTasks();
  }
}

export async function createPersonalTask(
  payload: TaskFormPayload
): Promise<TaskItem> {
  const nowIso = new Date().toISOString();
  const cleanDate = payload.dueDate || null;
  const cleanTime = cleanDate && payload.dueTime ? payload.dueTime : null;

  if (useLocalFallback) {
    const timing = evaluateTaskTiming(cleanDate, cleanTime, payload.status);
    const newItem: TaskItem = {
      id: `local-${Date.now()}`,
      title: payload.title.trim(),
      description: payload.description?.trim() || undefined,
      status: payload.status,
      importance: payload.importance,
      dueDate: cleanDate,
      dueTime: cleanTime,
      dueLabel: timing.dueLabel,
      isOverdue: timing.isOverdue,
      createdAt: nowIso,
      updatedAt: nowIso,
      subtasks: payload.subtasks.length > 0 ? payload.subtasks : undefined,
    };
    const tasks = loadLocalTasks();
    saveLocalTasks([newItem, ...tasks]);
    return newItem;
  }

  const response = await fetch("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
      status: toBackendStatus(payload.status),
      dueDate: buildBackendDueDateValue(cleanDate, cleanTime),
    }),
  });

  if (!response.ok) {
    throw new Error(`Không thể tạo công việc (HTTP ${response.status}).`);
  }

  const created = (await response.json()) as BackendTask;
  saveTaskUiMeta(created.id, {
    importance: payload.importance,
    dueTime: cleanTime,
    subtasks: payload.subtasks.length > 0 ? payload.subtasks : undefined,
  });

  return mapBackendTaskToItem(created);
}

export async function patchPersonalTask(
  taskId: string,
  updates: {
    title?: string;
    description?: string | null;
    status?: "TODO" | "IN_PROGRESS" | "DONE";
    dueDate?: string | null;
    dueTime?: string | null;
  },
  uiMeta?: TaskUiMeta
): Promise<TaskItem> {
  if (useLocalFallback) {
    const tasks = loadLocalTasks();
    let updatedItem: TaskItem | null = null;
    const nowIso = new Date().toISOString();

    const nextTasks = tasks.map((task) => {
      if (task.id !== taskId) return task;

      const nextStatus =
        updates.status !== undefined
          ? fromBackendStatus(updates.status)
          : task.status;
      const nextDueDate =
        updates.dueDate !== undefined ? updates.dueDate : task.dueDate ?? null;
      const nextDueTime = !nextDueDate
        ? null
        : updates.dueTime !== undefined
        ? updates.dueTime
        : uiMeta?.dueTime !== undefined
        ? uiMeta.dueTime
        : task.dueTime ?? null;
      const nextImportance = uiMeta?.importance ?? task.importance;
      const timing = evaluateTaskTiming(nextDueDate, nextDueTime, nextStatus);

      updatedItem = {
        ...task,
        title: updates.title ?? task.title,
        description:
          updates.description !== undefined
            ? updates.description ?? undefined
            : task.description,
        status: nextStatus,
        importance: nextImportance,
        dueDate: nextDueDate,
        dueTime: nextDueTime,
        dueLabel: timing.dueLabel,
        isOverdue: timing.isOverdue,
        updatedAt: nowIso,
        subtasks: uiMeta ? uiMeta.subtasks : task.subtasks,
      };
      return updatedItem;
    });

    saveLocalTasks(nextTasks);
    if (!updatedItem) throw new Error("Task not found");
    return updatedItem;
  }

  const backendBody: Record<string, unknown> = {};
  if (updates.title !== undefined) backendBody.title = updates.title;
  if (updates.description !== undefined)
    backendBody.description = updates.description;
  if (updates.status !== undefined) backendBody.status = updates.status;
  if (updates.dueDate !== undefined) {
    const cleanTime = updates.dueDate ? updates.dueTime ?? null : null;
    backendBody.dueDate = buildBackendDueDateValue(updates.dueDate, cleanTime);
  }

  const response = await fetch(`/api/tasks/${taskId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(backendBody),
  });

  if (!response.ok) {
    throw new Error(`Không thể cập nhật công việc (HTTP ${response.status}).`);
  }

  const updated = (await response.json()) as BackendTask;
  if (uiMeta) {
    saveTaskUiMeta(taskId, {
      ...uiMeta,
      dueTime:
        updates.dueDate !== undefined
          ? updates.dueDate
            ? updates.dueTime ?? null
            : null
          : uiMeta.dueTime,
    });
  }

  return mapBackendTaskToItem(updated);
}

export async function deletePersonalTask(taskId: string): Promise<void> {
  if (useLocalFallback) {
    const tasks = loadLocalTasks();
    saveLocalTasks(tasks.filter((t) => t.id !== taskId));
    removeTaskUiMeta(taskId);
    return;
  }

  const response = await fetch(`/api/tasks/${taskId}`, {
    method: "DELETE",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(`Không thể xóa công việc (HTTP ${response.status}).`);
  }

  removeTaskUiMeta(taskId);
}