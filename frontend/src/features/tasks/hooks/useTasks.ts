import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createPersonalTask,
  deletePersonalTask,
  fetchPersonalTasks,
  getSavedViewMode,
  getTodayDateString,
  patchPersonalTask,
  saveTaskUiMeta,
  saveViewMode,
  toBackendStatus,
} from "../api";
import {
  ImportanceGroupKey,
  PersonalViewMode,
  TaskFormPayload,
  TaskImportance,
  TaskItem,
  TaskStatus,
  TimeGroupKey,
} from "../types";

function getComparableDeadlineString(task: TaskItem): string | null {
  if (!task.dueDate) return null;
  return task.dueTime
    ? `${task.dueDate}T${task.dueTime}`
    : `${task.dueDate}T23:59`;
}

// BR-TASK-11: Deadline sớm nhất trước -> không deadline cuối -> tạo sớm nhất trước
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

// BR-TASK-12: Task Done xếp theo cập nhật gần nhất đứng trước
function compareDoneTasks(a: TaskItem, b: TaskItem): number {
  return b.updatedAt.localeCompare(a.updatedAt);
}

// BR-TASK-10: Xác định nhóm hiển thị theo Importance-based view
function resolveImportanceGroupKey(task: TaskItem): ImportanceGroupKey {
  if (task.importance === "important") {
    return task.isOverdue ? "important_overdue" : "important_not_overdue";
  }
  return task.isOverdue ? "normal_overdue" : "normal_not_overdue";
}

// Xác định nhóm hiển thị theo Time-based view
function resolveTimeGroupKey(task: TaskItem): TimeGroupKey {
  return task.isOverdue ? "overdue" : "not_overdue";
}

export function useTasks() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState<string>("");

  const [viewMode, setViewModeState] = useState<PersonalViewMode>(() =>
    getSavedViewMode()
  );

  const setViewMode = useCallback((mode: PersonalViewMode) => {
    setViewModeState(mode);
    saveViewMode(mode);
  }, []);

  const loadTasks = useCallback(async () => {
    setStatus("loading");
    setErrorMessage("");
    try {
      const data = await fetchPersonalTasks();
      setTasks(data);
      setStatus("ready");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Không thể tải danh sách công việc."
      );
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const changeTaskStatus = useCallback(
    async (taskId: string, nextStatus: TaskStatus) => {
      try {
        const updated = await patchPersonalTask(taskId, {
          status: toBackendStatus(nextStatus),
        });
        setTasks((prev) =>
          prev.map((task) => (task.id === taskId ? updated : task))
        );
      } catch (err) {
        alert(
          err instanceof Error ? err.message : "Không thể cập nhật trạng thái."
        );
      }
    },
    []
  );

  const toggleTaskCompleted = useCallback(
    async (taskId: string) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextStatus: TaskStatus =
        target.status === "completed" ? "todo" : "completed";
      await changeTaskStatus(taskId, nextStatus);
    },
    [tasks, changeTaskStatus]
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
          }
        );
        setTasks((prev) =>
          prev.map((task) => (task.id === taskId ? updated : task))
        );
      } catch (err) {
        alert(
          err instanceof Error
            ? err.message
            : "Không thể cập nhật mức độ quan trọng."
        );
      }
    },
    [tasks]
  );

  const toggleSubtaskCompleted = useCallback(
    (taskId: string, subtaskId: string) => {
      setTasks((prev) =>
        prev.map((task) => {
          if (task.id !== taskId || !task.subtasks) return task;
          const updatedSubtasks = task.subtasks.map((sub) =>
            sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub
          );
          saveTaskUiMeta(taskId, {
            importance: task.importance,
            dueTime: task.dueTime ?? null,
            subtasks: updatedSubtasks,
          });
          return { ...task, subtasks: updatedSubtasks };
        })
      );
    },
    []
  );

  const addTask = useCallback(async (payload: TaskFormPayload) => {
    if (!payload.title.trim()) return;
    try {
      const created = await createPersonalTask(payload);
      setTasks((prev) => [created, ...prev]);
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Không thể tạo công việc mới."
      );
    }
  }, []);

  const addQuickTask = useCallback(
    async (
      title: string,
      importance: TaskImportance = "normal",
      dueDate: string | null = getTodayDateString()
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
    [addTask]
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
            subtasks: payload.subtasks.length > 0 ? payload.subtasks : undefined,
          }
        );

        setTasks((prev) =>
          prev.map((task) => (task.id === taskId ? updated : task))
        );
      } catch (err) {
        alert(
          err instanceof Error ? err.message : "Không thể cập nhật công việc."
        );
      }
    },
    []
  );

  // BR-TASK-04: Xóa task cha xóa sạch toàn bộ subtask
  const deleteTask = useCallback(async (taskId: string) => {
    try {
      await deletePersonalTask(taskId);
      setTasks((prev) => prev.filter((task) => task.id !== taskId));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Không thể xóa công việc.");
    }
  }, []);

  const organizedLists = useMemo(() => {
    const activeTasks = tasks.filter((t) => t.status !== "completed");
    const doneTasks = tasks
      .filter((t) => t.status === "completed")
      .sort(compareDoneTasks);

    const timeGroups: Record<TimeGroupKey, TaskItem[]> = {
      overdue: [],
      not_overdue: [],
    };

    const importanceGroups: Record<ImportanceGroupKey, TaskItem[]> = {
      important_overdue: [],
      important_not_overdue: [],
      normal_overdue: [],
      normal_not_overdue: [],
    };

    for (const task of activeTasks) {
      timeGroups[resolveTimeGroupKey(task)].push(task);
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
      (t) => t.status !== "completed" && t.importance === "important"
    ).length;
    const todayTasks = tasks.filter((t) => t.dueDate === todayStr);
    const todayTotal = todayTasks.length;
    const todayCompleted = todayTasks.filter(
      (t) => t.status === "completed"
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