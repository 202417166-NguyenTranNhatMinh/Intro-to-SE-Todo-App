import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createPersonalTask,
  deletePersonalTask,
  evaluateTaskTiming,
  fetchPersonalTasks,
  getSavedViewMode,
  getTodayDateString,
  patchPersonalTask,
  saveViewMode,
  toBackendStatus,
} from "../api";
import {
  ImportanceGroupKey,
  PersonalViewMode,
  RecurringConfig,
  TaskFormPayload,
  TaskImportance,
  TaskItem,
  TaskStatus,
  TimeGroupKey,
} from "../types";

const RECURRING_STORAGE_KEY = "pulseflow_task_recurring_v1";

function loadRecurringMap(): Record<string, RecurringConfig> {
  try {
    const raw = localStorage.getItem(RECURRING_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, RecurringConfig>) : {};
  } catch {
    return {};
  }
}

function saveRecurringMap(map: Record<string, RecurringConfig>) {
  try {
    localStorage.setItem(RECURRING_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function getComparableDeadlineString(task: TaskItem): string | null {
  if (!task.dueDate) return null;
  return task.dueTime
    ? `${task.dueDate}T${task.dueTime}`
    : `${task.dueDate}T23:59`;
}

function compareTasksTimeBased(a: TaskItem, b: TaskItem): number {
  const aDue = getComparableDeadlineString(a);
  const bDue = getComparableDeadlineString(b);

  if (aDue && bDue) {
    if (aDue !== bDue) return aDue.localeCompare(bDue);
  } else if (aDue && !bDue) {
    return -1;
  } else if (!aDue && bDue) {
    return 1;
  }

  return a.createdAt.localeCompare(b.createdAt);
}

function compareDoneTasks(a: TaskItem, b: TaskItem): number {
  return b.updatedAt.localeCompare(a.updatedAt);
}

function resolveImportanceGroupKey(task: TaskItem): ImportanceGroupKey {
  if (task.importance === "important") {
    return task.isOverdue ? "important_overdue" : "important_not_overdue";
  }
  return task.isOverdue ? "normal_overdue" : "normal_not_overdue";
}

export function useTasks() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState<string>("");

  const [viewMode, setViewModeState] = useState<PersonalViewMode>("importance");
  const viewSaveQueue = useRef<Promise<void>>(Promise.resolve());

  const attachRecurringMetadata = useCallback((items: TaskItem[]): TaskItem[] => {
    const recurringMap = loadRecurringMap();
    return items.map((t) => ({
      ...t,
      recurring: recurringMap[t.id] ?? t.recurring ?? null,
    }));
  }, []);

  const setViewMode = useCallback((mode: PersonalViewMode) => {
    setViewModeState(mode);
    viewSaveQueue.current = viewSaveQueue.current
      .catch(() => {})
      .then(() => saveViewMode(mode));
    void viewSaveQueue.current.catch((err) => {
      alert(err instanceof Error ? err.message : "Không thể lưu cách xem.");
    });
  }, []);

  const loadTasks = useCallback(async () => {
    setStatus("loading");
    setErrorMessage("");
    try {
      const data = await fetchPersonalTasks();
      setTasks(attachRecurringMetadata(data));
      setStatus("ready");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Không thể tải danh sách công việc.",
      );
      setStatus("error");
    }
  }, [attachRecurringMetadata]);

  useEffect(() => {
    let active = true;
    void Promise.all([fetchPersonalTasks(), getSavedViewMode()])
      .then(([data, mode]) => {
        if (!active) return;
        setTasks(attachRecurringMetadata(data));
        setViewModeState(mode);
        setStatus("ready");
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách công việc.",
        );
        setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [attachRecurringMetadata]);

  const changeTaskStatus = useCallback(
    async (taskId: string, nextStatus: TaskStatus) => {
      try {
        const updated = await patchPersonalTask(taskId, {
          status: toBackendStatus(nextStatus),
        });
        setTasks((prev) =>
          prev.map((task) =>
            task.id === taskId
              ? { ...updated, recurring: task.recurring ?? null }
              : task,
          ),
        );
      } catch (err) {
        alert(
          err instanceof Error ? err.message : "Không thể cập nhật trạng thái.",
        );
      }
    },
    [],
  );

  const toggleTaskCompleted = useCallback(
    async (taskId: string) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextStatus: TaskStatus =
        target.status === "completed" ? "todo" : "completed";
      await changeTaskStatus(taskId, nextStatus);
    },
    [tasks, changeTaskStatus],
  );

  const toggleTaskImportance = useCallback(
    async (taskId: string) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextImportance: TaskImportance =
        target.importance === "important" ? "normal" : "important";

      try {
        const updated = await patchPersonalTask(
          taskId,
          {},
          {
            importance: nextImportance,
            dueTime: target.dueTime ?? null,
            subtasks: target.subtasks,
          },
        );
        setTasks((prev) =>
          prev.map((task) =>
            task.id === taskId
              ? { ...updated, recurring: task.recurring ?? null }
              : task,
          ),
        );
      } catch (err) {
        alert(
          err instanceof Error
            ? err.message
            : "Không thể cập nhật mức độ quan trọng.",
        );
      }
    },
    [tasks],
  );

  const toggleSubtaskCompleted = useCallback(
    async (taskId: string, subtaskId: string) => {
      const task = tasks.find((item) => item.id === taskId);
      if (!task?.subtasks) return;
      const subtasks = task.subtasks.map((item) =>
        item.id === subtaskId
          ? {
              ...item,
              completed: !item.completed,
              status: item.completed
                ? ("todo" as const)
                : ("completed" as const),
            }
          : item,
      );
      try {
        const updated = await patchPersonalTask(
          taskId,
          {},
          { importance: task.importance, subtasks },
        );
        setTasks((prev) =>
          prev.map((item) =>
            item.id === taskId
              ? { ...updated, recurring: item.recurring ?? null }
              : item,
          ),
        );
      } catch (err) {
        alert(
          err instanceof Error ? err.message : "Không thể cập nhật subtask.",
        );
      }
    },
    [tasks],
  );

  const addTask = useCallback(async (payload: TaskFormPayload) => {
    if (!payload.title.trim()) return;
    try {
      const created = await createPersonalTask(payload);
      if (payload.recurring?.enabled) {
        const map = loadRecurringMap();
        map[created.id] = payload.recurring;
        saveRecurringMap(map);
      }
      setTasks((prev) => [
        { ...created, recurring: payload.recurring ?? null },
        ...prev,
      ]);
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Không thể tạo công việc mới.",
      );
    }
  }, []);

  const addQuickTask = useCallback(
    async (
      title: string,
      importance: TaskImportance = "normal",
      dueDate: string | null = getTodayDateString(),
    ) => {
      await addTask({
        title,
        status: "todo",
        importance,
        dueDate,
        dueTime: null,
        subtasks: [],
      });
    },
    [addTask],
  );

  const updateTask = useCallback(
    async (taskId: string, payload: TaskFormPayload) => {
      if (!payload.title.trim()) return;
      try {
        const updated = await patchPersonalTask(
          taskId,
          {
            title: payload.title.trim(),
            description: payload.description?.trim() || null,
            status: toBackendStatus(payload.status),
            dueDate: payload.dueDate,
            dueTime: payload.dueDate ? payload.dueTime : null,
          },
          {
            importance: payload.importance,
            dueTime: payload.dueDate ? payload.dueTime : null,
            subtasks: payload.subtasks,
          },
        );

        const map = loadRecurringMap();
        if (payload.recurring?.enabled) {
          map[taskId] = payload.recurring;
        } else {
          delete map[taskId];
        }
        saveRecurringMap(map);

        setTasks((prev) =>
          prev.map((task) =>
            task.id === taskId
              ? { ...updated, recurring: payload.recurring ?? null }
              : task,
          ),
        );
      } catch (err) {
        alert(
          err instanceof Error ? err.message : "Không thể cập nhật công việc.",
        );
      }
    },
    [],
  );

  const deleteTask = useCallback(async (taskId: string) => {
    try {
      await deletePersonalTask(taskId);
      const map = loadRecurringMap();
      delete map[taskId];
      saveRecurringMap(map);
      setTasks((prev) => prev.filter((task) => task.id !== taskId));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Không thể xóa công việc.");
    }
  }, []);

  useEffect(() => {
    const refreshTaskTiming = () => {
      setTasks((currentTasks) =>
        currentTasks.map((task) => ({
          ...task,
          ...evaluateTaskTiming(
            task.dueDate ?? null,
            task.dueTime ?? null,
            task.status,
          ),
        })),
      );
    };

    const deadlines = tasks
      .filter(
        (task) => task.status !== "completed" && !task.isOverdue && task.dueDate,
      )
      .map((task) =>
        new Date(
          `${task.dueDate}T${task.dueTime ?? "23:59"}:00+07:00`,
        ).getTime(),
      )
      .filter(Number.isFinite);
    const nextDeadline = deadlines.length ? Math.min(...deadlines) : null;
    const timer =
      nextDeadline === null
        ? null
        : window.setTimeout(
            refreshTaskTiming,
            Math.min(
              Math.max(nextDeadline - Date.now() + 1, 1),
              2_147_483_647,
            ),
          );

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshTaskTiming();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", refreshTaskTiming);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", refreshTaskTiming);
    };
  }, [tasks]);

  const organizedLists = useMemo(() => {
    const activeTasks = tasks.filter((t) => t.status !== "completed");
    const doneTasks = tasks
      .filter((t) => t.status === "completed")
      .sort(compareDoneTasks);

    const timeGroups: Record<TimeGroupKey, TaskItem[]> = { all: [] };

    const importanceGroups: Record<ImportanceGroupKey, TaskItem[]> = {
      important_overdue: [],
      important_not_overdue: [],
      normal_overdue: [],
      normal_not_overdue: [],
    };

    for (const task of activeTasks) {
      timeGroups.all.push(task);
      importanceGroups[resolveImportanceGroupKey(task)].push(task);
    }

    (Object.keys(timeGroups) as TimeGroupKey[]).forEach((key) => {
      timeGroups[key].sort(compareTasksTimeBased);
    });

    (Object.keys(importanceGroups) as ImportanceGroupKey[]).forEach((key) => {
      importanceGroups[key].sort(compareTasksTimeBased);
    });

    return {
      timeGroups,
      importanceGroups,
      doneTasks,
    };
  }, [tasks]);

  const stats = useMemo(() => {
    const todayStr = getTodayDateString();
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "completed").length;
    const inProgress = tasks.filter((t) => t.status === "in_progress").length;
    const overdue = tasks.filter((t) => t.isOverdue).length;
    const importantOpen = tasks.filter(
      (t) => t.status !== "completed" && t.importance === "important",
    ).length;
    const todayTasks = tasks.filter((t) => t.dueDate === todayStr);
    const todayTotal = todayTasks.length;
    const todayCompleted = todayTasks.filter(
      (t) => t.status === "completed",
    ).length;

    return {
      total,
      completed,
      inProgress,
      overdue,
      importantOpen,
      todayTotal,
      todayCompleted,
    };
  }, [tasks]);

  return {
    tasks,
    organizedLists,
    stats,
    status,
    errorMessage,
    viewMode,
    setViewMode,
    reload: loadTasks,
    changeTaskStatus,
    toggleTaskCompleted,
    toggleTaskImportance,
    toggleSubtaskCompleted,
    addTask,
    addQuickTask,
    updateTask,
    deleteTask,
  };
}