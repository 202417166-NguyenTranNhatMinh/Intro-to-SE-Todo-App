import { useEffect } from "react";
import type { Dispatch, SetStateAction } from "react";
import { evaluateTaskTiming } from "../api";
import type { TaskItem } from "../types";

// Recalculate locally at the next deadline, including after a suspended tab resumes.
export function useTaskDeadlineClock(tasks: TaskItem[], setTasks: Dispatch<SetStateAction<TaskItem[]>>) {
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
      .filter((task) => task.status !== "completed" && !task.isOverdue && task.dueDate)
      .map((task) =>
        new Date(`${task.dueDate}T${task.dueTime ?? "23:59"}:00+07:00`).getTime(),
      )
      .filter(Number.isFinite);
    const nextDeadline = deadlines.length ? Math.min(...deadlines) : null;
    const timer = nextDeadline === null
      ? null
      : window.setTimeout(
          refreshTaskTiming,
          Math.min(Math.max(nextDeadline - Date.now() + 1, 1), 2_147_483_647),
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
  }, [tasks, setTasks]);
}
