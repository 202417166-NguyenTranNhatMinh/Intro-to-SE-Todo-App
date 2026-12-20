export type TaskStatus = "todo" | "in_progress" | "completed";
export type TaskImportance = "normal" | "important";
export type PersonalViewMode = "importance" | "time";

export type ImportanceGroupKey =
  | "important_overdue"
  | "important_not_overdue"
  | "normal_overdue"
  | "normal_not_overdue";

export type TimeGroupKey = "all";

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
  status?: TaskStatus;
}

export interface GroupTaskReference {
  groupId: string;
  groupName: string;
  originalTaskId: string;
  assigneeName?: string | null;
  canEdit?: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  importance: TaskImportance;
  dueDate?: string | null; // "YYYY-MM-DD" or null
  dueTime?: string | null; // "HH:mm" or null
  dueLabel: string;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  subtasks?: SubtaskItem[];
  groupReference?: GroupTaskReference;
}

export interface TaskFormPayload {
  title: string;
  description?: string;
  status: TaskStatus;
  importance: TaskImportance;
  dueDate: string | null; // "YYYY-MM-DD" or null
  dueTime: string | null; // "HH:mm" or null
  subtasks: SubtaskItem[];
}