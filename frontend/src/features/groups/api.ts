type ApiResponse<T> = {
  status: number;
  message: string;
  data: T | null;
};

export interface GroupMember { id: string; username: string | null; displayName: string; avatarUrl: string | null; }
export interface GroupSummary {
  id: string; name: string; description: string; hostId: string; role: "HOST" | "WORKER";
  joinedAt: string; createdAt: string; updatedAt: string; memberCount: number; openTaskCount: number; members: GroupMember[];
  stats: { total: number; done: number; inProgress: number; overdue: number; nextOverdueDeadline: string | null; dueToday: number; doneToday: number };
}
export interface GroupTask {
  id: string; groupId: string; title: string; description: string | null; status: "TODO" | "IN_PROGRESS" | "DONE";
  deadline: string | null; isOverdue: boolean; assignee: GroupMember | null;
  subtasks: { id: string; title: string; titleVersion: number; status: "TODO" | "IN_PROGRESS" | "DONE" }[];
  createdAt: string; updatedAt: string;
}
export interface GroupTaskInput { title: string; description: string | null; deadline: string | null; assigneeId: string | null; }
export interface GroupComment {
  id: string;
  taskId: string;
  content: string;
  createdAt: string;
  author: { id: string; username: string | null; displayName: string; avatarUrl: string | null };
}

export class GroupRequestError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, { credentials: "include", ...options,
    headers: { "Content-Type": "application/json", ...options?.headers } });
  checkDraftLimit(response);
  if (response.status === 204) return undefined as T;
  const body = await response.json() as ApiResponse<T>;
  if (!response.ok || body.data == null) throw new GroupRequestError(response.status, body.message || `HTTP ${response.status}`);
  return body.data;
}
export const fetchGroups = () => request<GroupSummary[]>("/api/groups");
export const createGroup = (name: string, description: string) => request<{ id: string }>("/api/groups", { method: "POST", body: JSON.stringify({ name, description }) });
export const fetchInvitationCount = (signal?: AbortSignal) =>
  request<{ count: number }>("/api/invitations/pending/count", { signal });
export const fetchGroupMembers = (id: string) => request<GroupMember[]>(`/api/groups/${id}/members`);
export function fetchGroupTasks(id: string, page: number, status: string, assignee: string, signal?: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: "20" });
  if (status !== "all") query.set("status", status);
  if (assignee !== "all") query.set("assigneeId", assignee);
  return request<{ items: GroupTask[]; pagination: { page: number; limit: number; total: number } }>(`/api/groups/${id}/tasks?${query}`, { signal });
}
export function fetchGroupTask(groupId: string, taskId: string, signal?: AbortSignal) {
  return request<GroupTask>(`/api/groups/${groupId}/tasks/${taskId}`, { signal });
}
export function fetchGroupComments(groupId: string, taskId: string, signal?: AbortSignal) {
  return request<GroupComment[]>(`/api/groups/${groupId}/tasks/${taskId}/comments`, { signal });
}
export function createGroupComment(groupId: string, taskId: string, content: string) {
  return request<GroupComment>(`/api/groups/${groupId}/tasks/${taskId}/comments`, {
    method: "POST",
    body: JSON.stringify({ content }),
  });
}
export function createGroupTask(id: string, body: GroupTaskInput) { return request<GroupTask>(`/api/groups/${id}/tasks`, { method: "POST", body: JSON.stringify(body) }); }
export function updateGroupTask(groupId: string, taskId: string, body: Partial<GroupTaskInput>) { return request<GroupTask>(`/api/groups/${groupId}/tasks/${taskId}`, { method: "PATCH", body: JSON.stringify(body) }); }
export function updateGroupTaskStatus(groupId: string, taskId: string, status: GroupTask["status"]) { return request<GroupTask>(`/api/groups/${groupId}/tasks/${taskId}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); }
export function deleteGroupTask(groupId: string, taskId: string) { return request<void>(`/api/groups/${groupId}/tasks/${taskId}`, { method: "DELETE" }); }
export function createGroupSubtask(groupId: string, taskId: string, title: string) { return request(`/api/groups/${groupId}/tasks/${taskId}/subtasks`, { method: "POST", body: JSON.stringify({ title }) }); }
export function updateGroupSubtask(groupId: string, taskId: string, subtaskId: string, body: { title: string; titleVersion: number } | { status: string }) { return request(`/api/groups/${groupId}/tasks/${taskId}/subtasks/${subtaskId}`, { method: "PATCH", body: JSON.stringify(body) }); }
export function deleteGroupSubtask(groupId: string, taskId: string, subtaskId: string) { return request<void>(`/api/groups/${groupId}/tasks/${taskId}/subtasks/${subtaskId}`, { method: "DELETE" }); }

interface GroupInvitation {
  id: string;
  status: "PENDING";
  expiresAt: string;
}

export async function inviteGroupMember(
  groupId: string,
  username: string,
): Promise<GroupInvitation> {
  const response = await fetch(
    `/api/groups/${encodeURIComponent(groupId)}/invitations`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    },
  );

  let result: ApiResponse<GroupInvitation> | null = null;
  try {
    result = (await response.json()) as ApiResponse<GroupInvitation>;
  } catch {
    throw new Error("Could not read the invitation response.");
  }

  if (!response.ok || !result?.data) {
    throw new Error(
      result?.message || `Could not send the invitation (HTTP ${response.status}).`,
    );
  }

  return result.data;
}

// ===== AI Task Suggestion API =====
export interface AiDraftSubtask {
  title: string;
}

export interface AiDraftTask {
  title: string;
  description: string | null;
  deadline: string | null;
  subtasks: AiDraftSubtask[];
}

export interface AiDraftResponse {
  tasks: AiDraftTask[];
}

export interface AiConfirmTaskInput {
  title: string;
  description?: string | null;
  deadline?: string | null;
  assigneeId?: string | null;
  subtasks: AiDraftSubtask[];
}

export function createAiTextDraft(groupId: string, text: string) {
  return request<AiDraftResponse>(
    `/api/groups/${encodeURIComponent(groupId)}/ai/draft/text`,
    {
      method: "POST",
      body: JSON.stringify({ text }),
    },
  );
}

export async function createAiFileDraft(
  groupId: string,
  file: File,
): Promise<AiDraftResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(
    `/api/groups/${encodeURIComponent(groupId)}/ai/draft/file`,
    {
      method: "POST",
      credentials: "include",
      body: formData,
    },
  );

  checkDraftLimit(response);
  if (response.status === 204) return { tasks: [] };
  const body = (await response.json()) as ApiResponse<AiDraftResponse>;
  if (!response.ok || body.data == null) {
    throw new Error(body.message || `HTTP ${response.status}`);
  }
  return body.data;
}

export function confirmAiDraft(groupId: string, tasks: AiConfirmTaskInput[]) {
  return request<unknown>(
    `/api/groups/${encodeURIComponent(groupId)}/ai/confirm`,
    {
      method: "POST",
      body: JSON.stringify({ tasks }),
    },
  );
}
export function fetchAssignedTasks(page: number, startDate: string, endDate: string, signal: AbortSignal) {
  const query = new URLSearchParams({ page: String(page) });
  if (startDate) query.set("startDate", startDate);
  if (endDate) query.set("endDate", endDate);
  return request<{ items: (GroupTask & { groupName: string })[]; pagination: { total: number } }>(
    `/api/users/me/group-tasks?${query}`, { signal });
}

export class DraftLimitError extends Error {
  constructor(readonly seconds: number, readonly daily: boolean) {
    super("Too many AI draft requests.");
  }
}

function checkDraftLimit(response: Response) {
  const seconds = Number(response.headers.get("Retry-After"));
  if (response.status === 429 && seconds > 0) throw new DraftLimitError(seconds, response.headers.get("X-AI-Limit") === "daily");
}
