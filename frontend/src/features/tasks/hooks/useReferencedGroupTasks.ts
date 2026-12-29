import { useTaskDeadlineClock } from "./useTaskDeadlineClock";
import { useEffect, useRef, useState } from "react";
import { fetchAssignedTasks, updateGroupTaskStatus } from "../../groups/api";
import { mapTask, toBackendStatus } from "../api";
import type { TaskItem, TaskStatus } from "../types";

export function useReferencedGroupTasks(startDate: string, endDate: string, page = 1, allPages = false) {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, refresh] = useState(0);
  useTaskDeadlineClock(tasks, setTasks);
  const loadedQuery = useRef("");
  useEffect(() => {
    const stream = new EventSource("/api/users/me/group-tasks/events");
    let pending: number | undefined;
    const sync = () => {
      if (pending !== undefined) return;
      pending = window.setTimeout(() => {
        pending = undefined;
        refresh(v => v + 1);
      }, 100);
    };
    stream.onopen = sync;
    stream.addEventListener("assigned-tasks.changed", sync);
    return () => { stream.close(); window.clearTimeout(pending); };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const key = JSON.stringify([startDate, endDate, page, allPages]);
      setLoading(loadedQuery.current !== key);
      setError("");
      const items: TaskItem[] = [];
      let current = page;
      let count: number;
      do {
        const result = await fetchAssignedTasks(current++, startDate, endDate, controller.signal);
        count = result.pagination.total;
        for (const raw of result.items) {
          items.push({ ...mapTask({ ...raw, importance: "NORMAL" }), groupReference: {
            groupId: raw.groupId, groupName: raw.groupName, originalTaskId: raw.id,
            assigneeName: raw.assignee?.displayName } });
        }
        if (!result.items.length) break;
      } while (allPages && items.length < count);
      if (!controller.signal.aborted) { loadedQuery.current = key; setTasks(items); setTotal(count); }
    }
    void load().catch(reason => {
      if (!controller.signal.aborted) { setTasks([]); setTotal(0); setError(reason.message); }
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, startDate, endDate, allPages, version]);

  async function changeGroupTaskStatus(id: string, status: TaskStatus) {
    const group = tasks.find(task => task.id === id)?.groupReference;
    if (!group) return;
    try {
      await updateGroupTaskStatus(group.groupId, id, toBackendStatus(status));
      refresh(v => v + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Update failed"); }
  }
  return { tasks, total, loading, initialLoading: loading && !loadedQuery.current, error, changeGroupTaskStatus };
}
