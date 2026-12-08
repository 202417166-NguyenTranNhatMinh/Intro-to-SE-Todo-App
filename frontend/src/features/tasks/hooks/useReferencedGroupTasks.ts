import { useCallback, useEffect, useMemo, useState } from "react";
import { evaluateTaskTiming, getTodayDateString } from "../api";
import { TaskItem, TaskStatus } from "../types";

const GROUP_TASKS_STORAGE_KEY = "pulseflow_aggregated_group_tasks_v1";
const VISIBILITY_PREF_KEY = "pulseflow_group_task_visibility_v1";

export interface GroupSummary {
  groupId: string;
  groupName: string;
  totalTasks: number;
  isHidden: boolean;
}

interface VisibilityPreference {
  hiddenGroupIds: string[];
  hiddenTaskIds: string[];
}

function createInitialGroupTasks(): TaskItem[] {
  const today = getTodayDateString();
  const nowIso = new Date().toISOString();
  return [
    {
      id: "grp-task-101",
      title: "Hoàn thiện tài liệu đặc tả SRS Sprint 2",
      description:
        "Rà soát lại Use Case Diagram và Sequence Diagram cho module Group.",
      status: "in_progress",
      importance: "important",
      dueDate: today,
      dueTime: "21:00",
      ...evaluateTaskTiming(today, "21:00", "in_progress"),
      createdAt: nowIso,
      updatedAt: nowIso,
      subtasks: [
        {
          id: "gsub-1",
          title: "Cập nhật luồng phân quyền Leader",
          completed: true,
        },
        {
          id: "gsub-2",
          title: "Kiểm tra ràng buộc dữ liệu API",
          completed: false,
        },
      ],
      groupReference: {
        groupId: "group-se-01",
        groupName: "SE Project - Team 4",
        originalTaskId: "grp-task-101",
        assigneeName: "Nhật Minh",
        canEdit: true,
      },
    },
    {
      id: "grp-task-102",
      title: "Tích hợp component Search & Filter vào Group Workspace",
      description:
        "Kết nối bộ lọc từ khóa và trạng thái cho danh sách công việc nhóm.",
      status: "todo",
      importance: "normal",
      dueDate: today,
      dueTime: "23:59",
      ...evaluateTaskTiming(today, "23:59", "todo"),
      createdAt: nowIso,
      updatedAt: nowIso,
      subtasks: [],
      groupReference: {
        groupId: "group-se-01",
        groupName: "SE Project - Team 4",
        originalTaskId: "grp-task-102",
        assigneeName: "Thành viên 4",
        canEdit: true,
      },
    },
    {
      id: "grp-task-103",
      title: "Chuẩn bị slide demo tuần tới",
      description:
        "Tổng hợp luồng Personal Task, Aggregated Group Task và Recurring.",
      status: "todo",
      importance: "important",
      dueDate: null,
      dueTime: null,
      ...evaluateTaskTiming(null, null, "todo"),
      createdAt: nowIso,
      updatedAt: nowIso,
      subtasks: [],
      groupReference: {
        groupId: "group-ui-02",
        groupName: "UI/UX Design Squad",
        originalTaskId: "grp-task-103",
        assigneeName: "Trưởng nhóm",
        canEdit: false,
      },
    },
  ];
}

function loadGroupTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(GROUP_TASKS_STORAGE_KEY);
    if (!raw) return createInitialGroupTasks();
    const parsed = JSON.parse(raw) as TaskItem[];
    return parsed.map((t) => ({
      ...t,
      ...evaluateTaskTiming(t.dueDate ?? null, t.dueTime ?? null, t.status),
    }));
  } catch {
    return createInitialGroupTasks();
  }
}

function loadVisibilityPref(): VisibilityPreference {
  try {
    const raw = localStorage.getItem(VISIBILITY_PREF_KEY);
    if (!raw) return { hiddenGroupIds: [], hiddenTaskIds: [] };
    const parsed = JSON.parse(raw) as Partial<VisibilityPreference>;
    return {
      hiddenGroupIds: Array.isArray(parsed.hiddenGroupIds)
        ? parsed.hiddenGroupIds
        : [],
      hiddenTaskIds: Array.isArray(parsed.hiddenTaskIds)
        ? parsed.hiddenTaskIds
        : [],
    };
  } catch {
    return { hiddenGroupIds: [], hiddenTaskIds: [] };
  }
}

export function useReferencedGroupTasks() {
  const [allGroupTasks, setAllGroupTasks] = useState<TaskItem[]>(() =>
    loadGroupTasks(),
  );
  const [visibility, setVisibility] = useState<VisibilityPreference>(() =>
    loadVisibilityPref(),
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        GROUP_TASKS_STORAGE_KEY,
        JSON.stringify(allGroupTasks),
      );
    } catch {
      // ignore storage errors
    }
  }, [allGroupTasks]);

  useEffect(() => {
    try {
      localStorage.setItem(VISIBILITY_PREF_KEY, JSON.stringify(visibility));
    } catch {
      // ignore storage errors
    }
  }, [visibility]);

  // Lắng nghe đồng bộ real-time khi tab khác (hoặc trang tạo task nhóm) thêm task mới
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === GROUP_TASKS_STORAGE_KEY && e.newValue) {
        setAllGroupTasks(loadGroupTasks());
      }
      if (e.key === VISIBILITY_PREF_KEY && e.newValue) {
        setVisibility(loadVisibilityPref());
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const hiddenGroupSet = useMemo(
    () => new Set(visibility.hiddenGroupIds),
    [visibility.hiddenGroupIds],
  );
  const hiddenTaskSet = useMemo(
    () => new Set(visibility.hiddenTaskIds),
    [visibility.hiddenTaskIds],
  );

  // Danh sách các nhóm hiện có kèm trạng thái ẩn/hiện
  const groups = useMemo<GroupSummary[]>(() => {
    const map = new Map<string, GroupSummary>();
    for (const task of allGroupTasks) {
      const gId = task.groupReference?.groupId ?? "group-default";
      const gName = task.groupReference?.groupName ?? "Group";
      const existing = map.get(gId);
      if (existing) {
        existing.totalTasks += 1;
      } else {
        map.set(gId, {
          groupId: gId,
          groupName: gName,
          totalTasks: 1,
          isHidden: hiddenGroupSet.has(gId),
        });
      }
    }
    return Array.from(map.values());
  }, [allGroupTasks, hiddenGroupSet]);

  const isTaskHidden = useCallback(
    (task: TaskItem) => {
      const gId = task.groupReference?.groupId ?? "group-default";
      return hiddenGroupSet.has(gId) || hiddenTaskSet.has(task.id);
    },
    [hiddenGroupSet, hiddenTaskSet],
  );

  const visibleGroupTasks = useMemo(
    () => allGroupTasks.filter((t) => !isTaskHidden(t)),
    [allGroupTasks, isTaskHidden],
  );

  const hiddenCount = allGroupTasks.length - visibleGroupTasks.length;

  // Toggle ẩn/hiện toàn bộ một Group
  const toggleHideGroup = useCallback((groupId: string) => {
    setVisibility((prev) => {
      const exists = prev.hiddenGroupIds.includes(groupId);
      return {
        ...prev,
        hiddenGroupIds: exists
          ? prev.hiddenGroupIds.filter((id) => id !== groupId)
          : [...prev.hiddenGroupIds, groupId],
      };
    });
  }, []);

  // Toggle ẩn/hiện một Task riêng lẻ
  const toggleHideTask = useCallback((taskId: string) => {
    setVisibility((prev) => {
      const exists = prev.hiddenTaskIds.includes(taskId);
      return {
        ...prev,
        hiddenTaskIds: exists
          ? prev.hiddenTaskIds.filter((id) => id !== taskId)
          : [...prev.hiddenTaskIds, taskId],
      };
    });
  }, []);

  // Hiện lại toàn bộ Group và Task đang ẩn
  const unhideAll = useCallback(() => {
    setVisibility({ hiddenGroupIds: [], hiddenTaskIds: [] });
  }, []);

  // Hàm dành cho module Group gọi khi tạo task mới trong nhóm -> tự động hiện lên bảng
  const syncNewGroupTask = useCallback((newTask: TaskItem) => {
    setAllGroupTasks((prev) => {
      const exists = prev.some((t) => t.id === newTask.id);
      if (exists) {
        return prev.map((t) => (t.id === newTask.id ? newTask : t));
      }
      return [newTask, ...prev];
    });
  }, []);

  const changeGroupTaskStatus = useCallback(
    (taskId: string, nextStatus: TaskStatus) => {
      setAllGroupTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          const timing = evaluateTaskTiming(
            t.dueDate ?? null,
            t.dueTime ?? null,
            nextStatus,
          );
          return {
            ...t,
            status: nextStatus,
            ...timing,
            updatedAt: new Date().toISOString(),
          };
        }),
      );
    },
    [],
  );

  const toggleGroupSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      setAllGroupTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId || !t.subtasks) return t;
          return {
            ...t,
            subtasks: t.subtasks.map((s) =>
              s.id === subtaskId ? { ...s, completed: !s.completed } : s,
            ),
            updatedAt: new Date().toISOString(),
          };
        }),
      );
    },
    [],
  );

  return {
    allGroupTasks,
    visibleGroupTasks,
    groups,
    hiddenGroupSet,
    hiddenTaskSet,
    hiddenCount,
    isTaskHidden,
    toggleHideGroup,
    toggleHideTask,
    unhideAll,
    syncNewGroupTask,
    changeGroupTaskStatus,
    toggleGroupSubtask,
  };
}