import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchGroups,
  fetchGroupTasks,
  GroupTask,
  updateGroupTaskStatus,
} from "../../groups/api";
import { TaskItem, TaskStatus } from "../types";

export interface GroupSummary {
  groupId: string;
  groupName: string;
  totalTasks: number;
}

function mapApiStatusToUi(status: GroupTask["status"]): TaskStatus {
  if (status === "IN_PROGRESS") return "in_progress";
  if (status === "DONE") return "completed";
  return "todo";
}

function mapUiStatusToApi(status: TaskStatus): GroupTask["status"] {
  if (status === "in_progress") return "IN_PROGRESS";
  if (status === "completed") return "DONE";
  return "TODO";
}

function formatDeadlineLabel(
  deadline: string | null,
  isOverdue: boolean,
): string {
  if (!deadline) return "No deadline";
  const formatted = new Date(deadline).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  });
  return isOverdue ? `${formatted} (Overdue)` : formatted;
}

export function useReferencedGroupTasks() {
  const [allGroupTasks, setAllGroupTasks] = useState<TaskItem[]>([]);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedGroupId, setSelectedGroupId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const apiGroups = await fetchGroups();
      const taskResults = await Promise.all(
        apiGroups.map(async (grp) => {
          const res = await fetchGroupTasks(grp.id, 1, "all", "all");
          return { grp, items: res.items };
        }),
      );

      const nextGroups: GroupSummary[] = taskResults.map(({ grp, items }) => ({
        groupId: grp.id,
        groupName: grp.name,
        totalTasks: items.length,
      }));

      const nextTasks: TaskItem[] = taskResults.flatMap(({ grp, items }) =>
        items.map((t) => ({
          id: t.id,
          title: t.title,
          description: t.description ?? undefined,
          status: mapApiStatusToUi(t.status),
          importance: "normal",
          dueDate: t.deadline ? t.deadline.slice(0, 10) : null,
          dueTime: null,
          dueLabel: formatDeadlineLabel(t.deadline, t.isOverdue),
          isOverdue: t.isOverdue,
          createdAt: t.createdAt,
          updatedAt: t.updatedAt,
          subtasks: t.subtasks.map((s) => ({
            id: s.id,
            title: s.title,
            completed: s.status === "DONE",
            status: mapApiStatusToUi(s.status),
          })),
          groupReference: {
            groupId: grp.id,
            groupName: grp.name,
            originalTaskId: t.id,
            assigneeName:
              t.assignee?.displayName ||
              (t.assignee?.username ? `@${t.assignee.username}` : null),
            canEdit: true,
          },
        })),
      );

      setGroups(nextGroups);
      setAllGroupTasks(nextTasks);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load group tasks.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const filteredGroupTasks = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return allGroupTasks.filter((t) => {
      const gId = t.groupReference?.groupId ?? "";
      if (selectedGroupId !== "all" && gId !== selectedGroupId) {
        return false;
      }

      if (!normalizedQuery) return true;

      const title = t.title.toLowerCase();

      return (
        title.includes(normalizedQuery)
      );
    });
  }, [allGroupTasks, selectedGroupId, searchQuery]);

  const hasActiveFilter =
    selectedGroupId !== "all" || searchQuery.trim().length > 0;

  const clearFilters = useCallback(() => {
    setSelectedGroupId("all");
    setSearchQuery("");
  }, []);

  const changeGroupTaskStatus = useCallback(
    async (taskId: string, nextStatus: TaskStatus) => {
      const target = allGroupTasks.find((t) => t.id === taskId);
      const groupId = target?.groupReference?.groupId;
      if (!groupId) return;

      setAllGroupTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)),
      );

      try {
        await updateGroupTaskStatus(
          groupId,
          taskId,
          mapUiStatusToApi(nextStatus),
        );
      } catch {
        void reload();
      }
    },
    [allGroupTasks, reload],
  );

  return {
    allGroupTasks,
    filteredGroupTasks,
    groups,
    loading,
    error,
    reload,
    selectedGroupId,
    setSelectedGroupId,
    searchQuery,
    setSearchQuery,
    hasActiveFilter,
    clearFilters,
    changeGroupTaskStatus,
  };
}