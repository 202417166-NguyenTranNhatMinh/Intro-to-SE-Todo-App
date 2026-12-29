import { ClockIcon, CornerDownRightIcon } from "../components/icons/TaskMetaIcons";
import { FormEvent, useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import type { AuthUser } from "../features/auth/types";
import { MY_TEAMS } from "../features/teams/data";
import { useSharedTasks } from "../features/tasks/TasksContext";
import {
  formatHeroDateHeading,
  getRelativeDateString,
  getTodayDateString,
} from "../features/tasks/api";
import type { SubtaskItem, TaskStatus } from "../features/tasks/types";
import "./TeamWorkspacePage.css";

type TeamTab = "boards" | "calendar" | "members" | "chat";

interface TeamTask {
  id: number;
  teamId: string;
  title: string;
  project: string;
  status: TaskStatus;
  assignees: string[];
  dueDate: string | null;
  dueTime?: string | null;
  comments: number;
  attachments: number;
  createdAt: number;
  updatedAt: number;
  subtasks: SubtaskItem[];
}

interface TeamChatMessage {
  id: number;
  author: string;
  initials: string;
  time: string;
  text: string;
  mine?: boolean;
}

function isTeamTask(value: unknown): value is TeamTask {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "title" in value &&
    typeof value.title === "string" &&
    "project" in value &&
    typeof value.project === "string"
  );
}

const initialTasks: TeamTask[] = [
  { id: 1, teamId: "website-redesign", title: "Design homepage wireframes", project: "Website Redesign", status: "todo", assignees: ["TT", "MK"], dueDate: getRelativeDateString(3), comments: 4, attachments: 2, createdAt: 1, updatedAt: 1, subtasks: [{ id: "1-1", title: "Define page sections", completed: true }, { id: "1-2", title: "Create low-fidelity layout", completed: false }] },
  { id: 2, teamId: "design-system-core", title: "Update brand guidelines", project: "Brand Refresh", status: "todo", assignees: ["AN"], dueDate: getRelativeDateString(6), comments: 2, attachments: 3, createdAt: 2, updatedAt: 2, subtasks: [{ id: "2-1", title: "Audit current brand assets", completed: false }, { id: "2-2", title: "Document updated colors", completed: false }] },
  { id: 3, teamId: "marketing-growth", title: "Create campaign visuals", project: "Marketing", status: "in_progress", assignees: ["JL", "TT"], dueDate: getRelativeDateString(1), comments: 8, attachments: 5, createdAt: 3, updatedAt: 3, subtasks: [{ id: "3-1", title: "Prepare illustration concepts", completed: true }, { id: "3-2", title: "Review campaign assets", completed: false }] },
  { id: 4, teamId: "website-redesign", title: "Build component library", project: "Website Redesign", status: "in_progress", assignees: ["MK"], dueDate: getRelativeDateString(4), comments: 5, attachments: 1, createdAt: 4, updatedAt: 4, subtasks: [{ id: "4-1", title: "Create button variants", completed: true }, { id: "4-2", title: "Add form components", completed: false }] },
  { id: 5, teamId: "website-redesign", title: "QA mobile experience", project: "Website Redesign", status: "in_progress", assignees: ["AN", "JL"], dueDate: getRelativeDateString(2), comments: 3, attachments: 2, createdAt: 5, updatedAt: 5, subtasks: [{ id: "5-1", title: "Test navigation on mobile", completed: false }] },
  { id: 6, teamId: "marketing-growth", title: "Approve launch copy", project: "Marketing", status: "todo", assignees: ["TT"], dueDate: getRelativeDateString(-1), comments: 6, attachments: 1, createdAt: 6, updatedAt: 6, subtasks: [{ id: "6-1", title: "Review headline options", completed: false }] },
  { id: 7, teamId: "q4-launch-squad", title: "Finalize sprint goals", project: "Team Planning", status: "completed", assignees: ["MK", "AN"], dueDate: getRelativeDateString(-2), comments: 7, attachments: 2, createdAt: 7, updatedAt: 9, subtasks: [{ id: "7-1", title: "Review sprint metrics", completed: true }] },
  { id: 8, teamId: "product-engineering", title: "Publish release notes", project: "Product", status: "completed", assignees: ["JL"], dueDate: getRelativeDateString(-3), comments: 2, attachments: 4, createdAt: 8, updatedAt: 8, subtasks: [{ id: "8-1", title: "Prepare release summary", completed: true }] },
  { id: 9, teamId: "customer-success", title: "Prepare customer onboarding guide", project: "Customer Success", status: "in_progress", assignees: ["DR", "MK"], dueDate: getRelativeDateString(2), comments: 2, attachments: 1, createdAt: 9, updatedAt: 9, subtasks: [{ id: "9-1", title: "Outline onboarding steps", completed: false }] },
];

const memberNamesByInitials: Record<string, string> = {
  TT: "Thu Thanh",
  MK: "Mai Khanh",
  AN: "Alex Nguyen",
  JL: "Jenny Lee",
  AR: "Alex Rivera",
  SC: "Sarah Chen",
  DR: "Diana Roberts",
  DK: "David Kim",
};

const TEAM_TASKS_PER_PAGE = 20;

function isOverdue(task: TeamTask, today: string): boolean {
  return task.status !== "completed" && !!task.dueDate && task.dueDate < today;
}

function compareByDueDate(a: TeamTask, b: TeamTask): number {
  if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
    return a.dueDate.localeCompare(b.dueDate);
  }
  if (a.dueDate && !b.dueDate) return -1;
  if (!a.dueDate && b.dueDate) return 1;
  return a.createdAt - b.createdAt;
}

function addDaysToDateString(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

function formatDueDate(dueDate: string | null, dueTime?: string | null): string {
  if (!dueDate) return "No deadline";
  const dateLabel = new Date(`${dueDate}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  if (!dueTime) return dateLabel;
  const [hours, minutes] = dueTime.split(":").map(Number);
  const timeLabel = `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
  return `${dateLabel} · ${timeLabel}`;
}

function Icon({ name }: { name: "search" | "bell" | "calendar" | "chat" | "team" | "board" | "chevron" | "plus" }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="6" /><path d="m20 20-4.7-4.7" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M10 21h4" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    chat: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" /><path d="M8 9h8M8 13h5" /></>,
    team: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    board: <><rect x="3" y="3" width="7" height="18" rx="2" /><rect x="14" y="3" width="7" height="11" rx="2" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    plus: <path d="M12 5v14M5 12h14" />,
  };
  return <svg className="team-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function TeamWorkspacePage({
  onSignOut,
  user,
}: {
  onSignOut: () => void;
  user?: AuthUser;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { section = "tasks", taskId, teamId } = useParams();
  const { stats } = useSharedTasks();
  const chatTaskId = taskId ?? searchParams.get("taskId") ?? undefined;
  const activeTab: TeamTab =
    chatTaskId
      ? "chat"
      : section === "calendar"
      ? "calendar"
      : section === "members"
        ? "members"
        : section === "chat"
          ? "chat"
          : "boards";
  const [tasks, setTasks] = useState(initialTasks);
  const [taskSearch, setTaskSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [teamChatDraft, setTeamChatDraft] = useState("");
  const [taskMessages, setTaskMessages] = useState<
    Record<string, TeamChatMessage[]>
  >({});
  const [isCompletedCollapsed, setIsCompletedCollapsed] = useState(false);
  const [expandedSubtasks, setExpandedSubtasks] = useState<Record<number, boolean>>({});
  const [newTaskSubtasks, setNewTaskSubtasks] = useState<SubtaskItem[]>([]);
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState(getRelativeDateString(3));
  const [newTaskDueTime, setNewTaskDueTime] = useState("09:00");
  const [newTaskAssignee, setNewTaskAssignee] = useState(
    MY_TEAMS[0].avatarInitials[0] ?? "none",
  );

  const routeState = location.state;
  const routeTask =
    typeof routeState === "object" &&
    routeState !== null &&
    "task" in routeState &&
    isTeamTask(routeState.task)
      ? routeState.task
      : undefined;
  const selectedTask =
    tasks.find((task) => String(task.id) === chatTaskId) ??
    (routeTask && String(routeTask.id) === chatTaskId ? routeTask : undefined);
  const selectedTeamId = teamId ?? selectedTask?.teamId ?? MY_TEAMS[0].id;
  const selectedTeam =
    MY_TEAMS.find((team) => team.id === selectedTeamId) ?? MY_TEAMS[0];
  const isHost = selectedTeam.role === "host";
  const workspaceTasks = tasks.filter((task) => task.teamId === selectedTeam.id);

  useEffect(() => {
    setIsModalOpen(false);
    setCurrentPage(1);
    setNewTaskAssignee(selectedTeam.avatarInitials[0] ?? "none");
  }, [selectedTeam.id]);

  const today = getTodayDateString();
  const todayTasks = workspaceTasks.filter((task) => task.dueDate === today);
  const todayTaskCount = todayTasks.length;
  const todayCompletedCount = todayTasks.filter(
    (task) => task.status === "completed",
  ).length;
  const completedTaskCount = workspaceTasks.filter(
    (task) => task.status === "completed",
  ).length;
  const openTaskCount = workspaceTasks.length - completedTaskCount;
  const inProgressCount = workspaceTasks.filter(
    (task) => task.status === "in_progress",
  ).length;
  const overdueTaskCount = workspaceTasks.filter((task) =>
    isOverdue(task, today),
  ).length;
  const todayCompletionPercent = todayTaskCount
    ? Math.round((todayCompletedCount / todayTaskCount) * 100)
    : 0;
  const effectiveAssigneeFilter =
    assigneeFilter === "all" ||
    assigneeFilter === "unassigned" ||
    selectedTeam.avatarInitials.includes(assigneeFilter)
      ? assigneeFilter
      : "all";

  useEffect(() => {
    setCurrentPage(1);
  }, [taskSearch, statusFilter, effectiveAssigneeFilter]);

  const visibleTasks = workspaceTasks.filter((task) => {
    const matchesTaskSearch = `${task.title} ${task.project}`
      .toLowerCase()
      .includes(taskSearch.toLowerCase());
    const matchesStatus = statusFilter === "all" || task.status === statusFilter;
    const matchesAssignee =
      effectiveAssigneeFilter === "all" ||
      (effectiveAssigneeFilter === "unassigned"
        ? task.assignees.length === 0
        : task.assignees.includes(effectiveAssigneeFilter));
    return (
      matchesTaskSearch &&
      matchesStatus &&
      matchesAssignee
    );
  });
  const activeTasks = visibleTasks
    .filter((task) => task.status !== "completed")
    .sort(compareByDueDate);
  const tomorrow = addDaysToDateString(today, 1);
  const taskGroups = [
    {
      key: "overdue",
      label: "Overdue",
      dotTone: "overdue",
      tasks: activeTasks.filter((task) => isOverdue(task, today)),
    },
    {
      key: "today",
      label: "Today",
      dotTone: "today",
      tasks: activeTasks.filter((task) => task.dueDate === today),
    },
    {
      key: "tomorrow",
      label: "Tomorrow",
      dotTone: "future",
      tasks: activeTasks.filter((task) => task.dueDate === tomorrow),
    },
    {
      key: "upcoming",
      label: "Upcoming",
      dotTone: "future",
      tasks: activeTasks.filter(
        (task) => task.dueDate !== null && task.dueDate > tomorrow,
      ),
    },
    {
      key: "no-due-date",
      label: "No Due Date",
      dotTone: "future",
      tasks: activeTasks.filter((task) => task.dueDate === null),
    },
  ];
  const completedTasks = visibleTasks
    .filter((task) => task.status === "completed")
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const orderedVisibleTasks = [
    ...taskGroups.flatMap((group) => group.tasks),
    ...completedTasks,
  ];
  const totalPages = Math.ceil(orderedVisibleTasks.length / TEAM_TASKS_PER_PAGE);
  const activePage = Math.min(currentPage, Math.max(totalPages, 1));
  const pageStart = (activePage - 1) * TEAM_TASKS_PER_PAGE;
  const visiblePageTaskIds = new Set(
    orderedVisibleTasks
      .slice(pageStart, pageStart + TEAM_TASKS_PER_PAGE)
      .map((task) => task.id),
  );
  const pageTaskGroups = taskGroups.map((group) => ({
    ...group,
    tasks: group.tasks.filter((task) => visiblePageTaskIds.has(task.id)),
  }));
  const pageCompletedTasks = completedTasks.filter((task) =>
    visiblePageTaskIds.has(task.id),
  );
  const pageItems: (number | "start-ellipsis" | "end-ellipsis")[] = [];
  if (totalPages <= 7) {
    pageItems.push(...Array.from({ length: totalPages }, (_, index) => index + 1));
  } else {
    pageItems.push(1);
    const middleStart = Math.max(2, activePage - 1);
    const middleEnd = Math.min(totalPages - 1, activePage + 1);
    if (middleStart > 2) pageItems.push("start-ellipsis");
    for (let page = middleStart; page <= middleEnd; page += 1) {
      pageItems.push(page);
    }
    if (middleEnd < totalPages - 1) pageItems.push("end-ellipsis");
    pageItems.push(totalPages);
  }
  const currentTaskMessages = selectedTask
    ? taskMessages[`task-${selectedTask.id}`] ?? []
    : [];

  function createTask(event: FormEvent) {
    event.preventDefault();
    if (!newTitle.trim()) return;
    const now = Date.now();
    setTasks((current) => [
      ...current,
      {
        id: now,
        teamId: selectedTeam.id,
        title: newTitle.trim(),
        project: selectedTeam.name,
        status: "todo",
        assignees: newTaskAssignee === "none" ? [] : [newTaskAssignee],
        dueDate: newTaskDueDate || null,
        dueTime: newTaskDueDate ? newTaskDueTime || null : null,
        comments: 0,
        attachments: 0,
        createdAt: now,
        updatedAt: now,
        subtasks: newTaskSubtasks,
      },
    ]);
    setNewTitle("");
    setNewTaskSubtasks([]);
    setSubtaskDraft("");
    setNewTaskDueDate(getRelativeDateString(3));
    setNewTaskDueTime("09:00");
    setIsModalOpen(false);
  }

  function changeTaskStatus(id: number, status: TaskStatus) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, status, updatedAt: Date.now() } : task,
      ),
    );
  }

  interface TeamTaskRowProps {
    task: TeamTask;
    today: string;
    isSubtasksOpen: boolean;
    onToggleCompleted: () => void;
    onStatusChange: (status: TaskStatus) => void;
    onToggleSubtask: (taskId: number, subtaskId: string) => void;
    onToggleSubtasks: () => void;
    onOpenChat: () => void;
  }

  function TeamTaskRow({
    task,
    today,
    isSubtasksOpen,
    onToggleCompleted,
    onStatusChange,
    onToggleSubtask,
    onToggleSubtasks,
    onOpenChat,
  }: TeamTaskRowProps) {
    const isCompleted = task.status === "completed";
    const completedSubtasks = task.subtasks.filter((subtask) => subtask.completed).length;
    const hasSubtasks = task.subtasks.length > 0;
    const overdue = isOverdue(task, today);

    return (
      <article className={`pf-task-card ${isCompleted ? "pf-task-card--completed" : ""}`}>
        <button
          type="button"
          className={`pf-task-checkbox ${isCompleted ? "pf-task-checkbox--checked" : ""}`}
          aria-label={isCompleted ? `Reopen ${task.title}` : `Complete ${task.title}`}
          onClick={onToggleCompleted}
        >
          {isCompleted && <span aria-hidden="true">✓</span>}
        </button>

        <div className="pf-task-body">
          <h3 className="pf-task-title">{task.title}</h3>
          <p className="pf-task-desc">{task.project}</p>
          <div className="pf-task-meta">
            <select
              className={`pf-status-select pf-status-select--${task.status}`}
              aria-label={`Status for ${task.title}`}
              value={task.status}
              onChange={(event) => onStatusChange(event.target.value as TaskStatus)}
            >
              <option value="todo">Todo</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Done</option>
            </select>
            <span className={`pf-meta-item ${overdue ? "pf-meta-item--overdue" : ""}`}>
              <ClockIcon /> {formatDueDate(task.dueDate, task.dueTime)}
            </span>
            <span className="pf-meta-item team-task-assignees">
              Assigned: {task.assignees.length
                ? task.assignees
                    .map((initials) => memberNamesByInitials[initials] ?? initials)
                    .join(", ")
                : "Unassigned"}
            </span>
            {hasSubtasks && (
              <span className="pf-meta-item">
                <CornerDownRightIcon /> {completedSubtasks}/{task.subtasks.length} subtasks
              </span>
            )}
          </div>

          <button
            type="button"
            className="team-task-chat-link"
            aria-label={`Open team chat for ${task.title}`}
            onClick={onOpenChat}
          >
            <Icon name="chat" />
            <span>Team chat</span>
            <span className="team-task-chat-link__count">{task.comments}</span>
          </button>

          {hasSubtasks && isSubtasksOpen && (
            <div className="pf-subtask-list">
              {task.subtasks.map((subtask) => (
                <label className="pf-subtask-item" key={subtask.id}>
                  <input
                    type="checkbox"
                    checked={subtask.completed}
                    onChange={() => onToggleSubtask(task.id, subtask.id)}
                  />
                  <span className={subtask.completed ? "pf-subtask-item--done" : ""}>
                    {subtask.title}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        {hasSubtasks && (
          <div className="pf-task-right-col">
            <button
              type="button"
              className={`pf-chevron-btn ${isSubtasksOpen ? "pf-chevron-btn--open" : ""}`}
              aria-expanded={isSubtasksOpen}
              aria-label={isSubtasksOpen ? "Collapse subtasks" : "Expand subtasks"}
              onClick={onToggleSubtasks}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          </div>
        )}
      </article>
    );
  }

  function toggleTaskCompleted(task: TeamTask) {
    changeTaskStatus(
      task.id,
      task.status === "completed" ? "todo" : "completed",
    );
  }

  function toggleSubtask(taskId: number, subtaskId: string) {
    setTasks((current) =>
      current.map((task) =>
        task.id === taskId
          ? {
              ...task,
              updatedAt: Date.now(),
              subtasks: task.subtasks.map((subtask) =>
                subtask.id === subtaskId
                  ? { ...subtask, completed: !subtask.completed }
                  : subtask,
              ),
            }
          : task,
      ),
    );
  }

  function addSubtaskToNewTask() {
    const title = subtaskDraft.trim();
    if (!title) return;
    setNewTaskSubtasks((current) => [
      ...current,
      { id: `new-${Date.now()}`, title, completed: false },
    ]);
    setSubtaskDraft("");
  }

  function sendTeamChatMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = teamChatDraft.trim();
    if (!selectedTask || !text) return;
    const conversationKey = `task-${selectedTask.id}`;
    setTaskMessages((current) => ({
      ...current,
      [conversationKey]: [
        ...(current[conversationKey] ?? []),
        {
          id: Date.now(),
          author: "Thu Thanh",
          initials: "TT",
          time: new Date().toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          }),
          text,
          mine: true,
        },
      ],
    }));
    setTasks((current) =>
      current.map((task) =>
        task.id === selectedTask.id
          ? { ...task, comments: task.comments + 1, updatedAt: Date.now() }
          : task,
      ),
    );
    setTeamChatDraft("");
  }

  return (
    <AppShell
      primaryActionLabel="New Task"
      showPrimaryAction={isHost}
      onPrimaryAction={() => setIsModalOpen(true)}
      taskCountBadge={stats.total}
      user={user}
      onSignOut={onSignOut}
    >
      <main className="pf-content team-content">
          {!chatTaskId && activeTab !== "chat" && (
            <>
              <div className="team-heading">
                <div className="team-heading__top">
                  <div className="team-heading__copy">
                    <p>
                      <Link to="/team/tasks" className="team-heading__back">
                        <span className="team-heading__back-icon" aria-hidden="true">←</span>
                        My Teams
                      </Link>
                      <span className="team-heading__separator"> / </span>
                      {selectedTeam.name}
                    </p>
                    <h1>Team Tasks</h1>
                  </div>
                </div>
                <div className="team-date-card">
                  <h2>{formatHeroDateHeading()}</h2>
                  <p>
                    {todayTaskCount} {todayTaskCount === 1 ? "task" : "tasks"} due today
                    {" · "}
                    {overdueTaskCount} overdue{" "}
                    {overdueTaskCount === 1 ? "item" : "items"} need attention.
                  </p>
                </div>
              </div>

              <section className="pf-stats-grid team-stats-grid" aria-label="Team task statistics">
                <article className="pf-stat-card">
                  <div className="pf-stat-card__top">
                    <span className="pf-stat-card__label">Due Today Completed</span>
                    <span className="pf-stat-card__icon" aria-hidden="true">✓</span>
                  </div>
                  <div className="pf-stat-card__value-row">
                    <span className="pf-stat-card__value">{todayCompletedCount}</span>
                    <span className="pf-stat-card__sub">/ {todayTaskCount} done</span>
                    <span className="pf-stat-card__badge">{todayCompletionPercent}%</span>
                  </div>
                  <div className="pf-progress-track">
                    <div className="pf-progress-fill" style={{ width: `${todayCompletionPercent}%` }} />
                  </div>
                </article>
                <article className="pf-stat-card">
                  <div className="pf-stat-card__top">
                    <span className="pf-stat-card__label">Total Tasks</span>
                    <span className="pf-stat-card__icon" aria-hidden="true">☰</span>
                  </div>
                  <div className="pf-stat-card__value-row">
                    <span className="pf-stat-card__value">{workspaceTasks.length}</span>
                    <span className="pf-stat-card__sub">in workspace</span>
                  </div>
                  <p className="pf-stat-card__footnote">{completedTaskCount} completed overall</p>
                </article>
                <article className="pf-stat-card">
                  <div className="pf-stat-card__top">
                    <span className="pf-stat-card__label">Open Tasks</span>
                    <span className="pf-stat-card__icon" aria-hidden="true">↗</span>
                  </div>
                  <div className="pf-stat-card__value-row">
                    <span className="pf-stat-card__value">{openTaskCount}</span>
                    <span className="pf-stat-card__sub">not completed</span>
                  </div>
                  <p className="pf-stat-card__footnote">{inProgressCount} currently in progress</p>
                </article>
                <article className="pf-stat-card">
                  <div className="pf-stat-card__top">
                    <span className="pf-stat-card__label">Overdue Attention</span>
                    <span className="pf-stat-card__icon team-stats-grid__warning" aria-hidden="true">!</span>
                  </div>
                  <div className="pf-stat-card__value-row">
                    <span className="pf-stat-card__value">{overdueTaskCount}</span>
                    <span className="pf-stat-card__sub team-stats-grid__critical">Critical items</span>
                  </div>
                  <p className="pf-stat-card__footnote">Prioritize overdue tasks first</p>
                </article>
              </section>

              <div className="team-list-toolbar">
                <div className="team-tabs" role="tablist" aria-label="Team views">
                  {([
                    ["boards", "Boards"],
                    ["members", "Members"],
                  ] as [TeamTab, string][]).map(([id, label]) => (
                    <button
                      key={id}
                      role="tab"
                      aria-selected={activeTab === id}
                      className={activeTab === id ? "active" : ""}
                      onClick={() => navigate(id === "boards" ? "/team/tasks" : `/team/${id}`)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="team-list-controls">
                  <label>
                    <span>Member:</span>
                    <select
                      aria-label="Filter team tasks by member"
                      value={effectiveAssigneeFilter}
                      onChange={(event) => setAssigneeFilter(event.target.value)}
                    >
                      <option value="all">All members</option>
                      {selectedTeam.avatarInitials.map((initials) => (
                        <option value={initials} key={initials}>
                          {memberNamesByInitials[initials] ?? initials}
                        </option>
                      ))}
                      <option value="unassigned">Unassigned</option>
                    </select>
                  </label>
                  <label>
                    <span>Status:</span>
                    <select
                      aria-label="Filter team tasks by status"
                      value={statusFilter}
                      onChange={(event) => setStatusFilter(event.target.value as TaskStatus | "all")}
                    >
                      <option value="all">All</option>
                      <option value="todo">Todo</option>
                      <option value="in_progress">In progress</option>
                      <option value="completed">Done</option>
                    </select>
                  </label>
                </div>
              </div>
              {activeTab === "boards" && (
                <div className="team-task-search-row">
                  <label className="team-task-search">
                    <Icon name="search" />
                    <input
                      value={taskSearch}
                      onChange={(event) => setTaskSearch(event.target.value)}
                      placeholder="Search tasks, docs, discussions..."
                      aria-label="Search team tasks"
                    />
                  </label>
                  {isHost && (
                    <button className="team-heading__button" onClick={() => setIsModalOpen(true)}>
                      <Icon name="plus" />Add Task
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {activeTab === "boards" && (
            <div className="team-task-groups">
              {pageTaskGroups.map(({ key, label, dotTone, tasks: groupTasks }) => {
                if (groupTasks.length === 0) return null;
                const totalGroupTasks =
                  taskGroups.find((group) => group.key === key)?.tasks.length ??
                  groupTasks.length;

                return (
                  <section className="pf-task-group" key={key}>
                    <header className="pf-group-header">
                      <span className={`pf-group-dot pf-group-dot--${dotTone}`} />
                      <h2 className="pf-group-title" style={{ margin: 0 }}>
                        {label}
                      </h2>
                      <span className="pf-group-count">{totalGroupTasks}</span>
                    </header>
                    <div className="pf-task-list">
                      {groupTasks.map((task) => (
                        <TeamTaskRow
                          key={task.id}
                          task={task}
                          today={today}
                          isSubtasksOpen={expandedSubtasks[task.id] ?? false}
                          onToggleCompleted={() => toggleTaskCompleted(task)}
                          onStatusChange={(status) =>
                            changeTaskStatus(task.id, status)
                          }
                          onToggleSubtask={toggleSubtask}
                          onToggleSubtasks={() =>
                            setExpandedSubtasks((current) => ({
                              ...current,
                              [task.id]: !current[task.id],
                            }))
                          }
                          onOpenChat={() =>
                            navigate(`/team/chat?taskId=${task.id}`, {
                              state: { task },
                            })
                          }
                        />
                      ))}
                    </div>
                  </section>
                );
              })}

              {pageCompletedTasks.length > 0 && (
                <section className="pf-task-group">
                  <button
                    type="button"
                    className="pf-group-header"
                    aria-expanded={!isCompletedCollapsed}
                    onClick={() => setIsCompletedCollapsed((collapsed) => !collapsed)}
                  >
                    <span className="pf-group-dot pf-group-dot--future" />
                    <h2 className="pf-group-title" style={{ margin: 0 }}>
                      Completed
                    </h2>
                    <span className="pf-group-count">{completedTasks.length}</span>
                    <span className="team-task-group-chevron">
                      {isCompletedCollapsed ? "▸" : "▾"}
                    </span>
                  </button>
                  {!isCompletedCollapsed && (
                    <div className="pf-task-list">
                      {pageCompletedTasks.map((task) => (
                        <TeamTaskRow
                          key={task.id}
                          task={task}
                          today={today}
                          isSubtasksOpen={expandedSubtasks[task.id] ?? false}
                          onToggleCompleted={() => toggleTaskCompleted(task)}
                          onStatusChange={(status) =>
                            changeTaskStatus(task.id, status)
                          }
                          onToggleSubtask={toggleSubtask}
                          onToggleSubtasks={() =>
                            setExpandedSubtasks((current) => ({
                              ...current,
                              [task.id]: !current[task.id],
                            }))
                          }
                          onOpenChat={() =>
                            navigate(`/team/chat?taskId=${task.id}`, {
                              state: { task },
                            })
                          }
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {visibleTasks.length === 0 && (
                <div className="pf-state-box">No team tasks found.</div>
              )}
              {totalPages > 1 && (
                <nav className="team-pagination" aria-label="Task pages">
                  <span>
                    Showing {pageStart + 1}–
                    {Math.min(pageStart + TEAM_TASKS_PER_PAGE, orderedVisibleTasks.length)} of{" "}
                    {orderedVisibleTasks.length} tasks
                  </span>
                  <div className="team-pagination__controls">
                    <button
                      type="button"
                      onClick={() => setCurrentPage(activePage - 1)}
                      disabled={activePage === 1}
                    >
                      Previous
                    </button>
                    {pageItems.map((page) =>
                      typeof page === "number" ? (
                        <button
                          type="button"
                          key={page}
                          className={activePage === page ? "active" : ""}
                          aria-current={activePage === page ? "page" : undefined}
                          aria-label={`Go to page ${page}`}
                          onClick={() => setCurrentPage(page)}
                        >
                          {page}
                        </button>
                      ) : (
                        <span key={page} className="team-pagination__ellipsis" aria-hidden="true">
                          …
                        </span>
                      ),
                    )}
                    <button
                      type="button"
                      onClick={() => setCurrentPage(activePage + 1)}
                      disabled={activePage === totalPages}
                    >
                      Next
                    </button>
                  </div>
                </nav>
              )}
            </div>
          )}

          {activeTab === "members" && <section className="team-placeholder"><h2>Team members</h2><div className="team-member-grid">{["Thu Thanh", "Mai Khanh", "Alex Nguyen", "Jenny Lee"].map((name, index) => <article key={name}><span className="team-avatar">{["TT", "MK", "AN", "JL"][index]}</span><h3>{name}</h3><p>{index === 0 ? "Host" : "Member"}</p></article>)}</div></section>}

          {activeTab === "chat" && (
            <section className="team-chat-page">
              <div className="team-chat-page__intro">
                <p className="team-chat-page__breadcrumb">
                  Workspace <span>›</span> {selectedTeam.name}
                </p>
                <h1>{selectedTask ? selectedTask.title : "Team Chat"}</h1>
                <p className="team-chat-page__description">
                  {selectedTask
                    ? `${selectedTask.project} · Task discussion`
                    : "Discuss project work and share updates with the team."}
                </p>
              </div>
              <nav className="team-chat-page__tabs" aria-label="Team workspace sections">
                {[
                  ["Team Tasks", "/team/tasks"],
                  ["Projects & Boards", "/team/projects"],
                  ["Members", "/team/members"],
                  ["Calendar & Timeline", "/team/calendar"],
                  ["Team Chat", "/team/chat"],
                ].map(([label, path]) => (
                  <button
                    type="button"
                    key={path}
                    className={path === "/team/chat" ? "active" : ""}
                    onClick={() => navigate(path)}
                  >
                    {label}
                  </button>
                ))}
              </nav>
              <div className="team-chat-grid">
                {selectedTask ? (
                  <section className="team-chat-conversation">
                    <header className="team-chat-conversation__header">
                      <div>
                        <h2>{selectedTask.title}</h2>
                        <p>{selectedTask.project} · Task discussion</p>
                      </div>
                      <span>{selectedTask.assignees.length} members</span>
                    </header>
                    <div
                      className="team-chat-messages"
                      role="log"
                      aria-label={`Messages for ${selectedTask.title}`}
                    >
                      {currentTaskMessages.length === 0 ? (
                        <p className="team-chat-empty">
                          No messages yet. Start the conversation.
                        </p>
                      ) : (
                        currentTaskMessages.map((message) => (
                          <article
                            className={`team-chat-message ${message.mine ? "team-chat-message--mine" : ""}`}
                            key={message.id}
                          >
                            <span className="team-avatar">{message.initials}</span>
                            <div>
                              <header>
                                <strong>{message.author}</strong>
                                <time>{message.time}</time>
                              </header>
                              <p>{message.text}</p>
                            </div>
                          </article>
                        ))
                      )}
                    </div>
                    <form
                      className="team-chat-composer"
                      onSubmit={sendTeamChatMessage}
                    >
                      <input
                        value={teamChatDraft}
                        onChange={(event) => setTeamChatDraft(event.target.value)}
                        placeholder={`Message about ${selectedTask.title}...`}
                        aria-label="Write a message about this task"
                      />
                      <button type="submit" disabled={!teamChatDraft.trim()}>
                        Send
                      </button>
                    </form>
                  </section>
                ) : (
                  <div className="team-chat-no-task" role="status">
                    <h2>No task selected</h2>
                    <p>
                      Open a task and choose Team chat to view its discussion.
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}
      </main>

      {isHost && isModalOpen && (
        <div className="team-modal-backdrop" role="presentation" onMouseDown={() => setIsModalOpen(false)}>
          <form className="team-modal" onSubmit={createTask} onMouseDown={(event) => event.stopPropagation()}>
            <header className="team-modal__header">
              <div>
                <span className="team-modal__eyebrow">TEAM TASK</span>
                <h2>Create a task</h2>
                <p>Add the details and set a deadline for your team.</p>
              </div>
              <button
                type="button"
                className="team-modal__close"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close"
              >
                ×
              </button>
            </header>
            <label className="team-modal__field">
              Task title
              <input
                autoFocus
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="What needs to be done?"
                required
              />
            </label>
            <label className="team-modal__field">
              Team
              <input value={selectedTeam.name} readOnly />
            </label>
            <label className="team-modal__field">
              Assign to
              <select
                value={newTaskAssignee}
                onChange={(event) => setNewTaskAssignee(event.target.value)}
              >
                <option value="none">Unassigned</option>
                {selectedTeam.avatarInitials.map((initials) => (
                  <option value={initials} key={initials}>
                    {memberNamesByInitials[initials] ?? initials}
                  </option>
                ))}
              </select>
            </label>
            <div className="team-modal__date-row">
              <label className="team-modal__field">
                Due date
                <input
                  type="date"
                  value={newTaskDueDate}
                  onChange={(event) => setNewTaskDueDate(event.target.value)}
                />
              </label>
              <label className="team-modal__field">
                Time
                <input
                  type="time"
                  value={newTaskDueTime}
                  onChange={(event) => setNewTaskDueTime(event.target.value)}
                  disabled={!newTaskDueDate}
                />
              </label>
            </div>
            <section className="team-modal__subtasks">
              <div className="team-modal__subtasks-heading">
                <div>
                  <h3>Subtasks</h3>
                  <p>Optional steps to break down this task.</p>
                </div>
                <span>{newTaskSubtasks.length}</span>
              </div>
              <div className="team-modal__subtask-input">
                <input
                  id="team-subtask-input"
                  value={subtaskDraft}
                  onChange={(event) => setSubtaskDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addSubtaskToNewTask();
                    }
                  }}
                  placeholder="Add a subtask..."
                  aria-label="New subtask"
                />
                <button
                  type="button"
                  onClick={addSubtaskToNewTask}
                  disabled={!subtaskDraft.trim()}
                >
                  <Icon name="plus" />
                  Add
                </button>
              </div>
              {newTaskSubtasks.length > 0 && (
                <ul>
                  {newTaskSubtasks.map((subtask) => (
                    <li key={subtask.id}>
                      {subtask.title}
                      <button
                        type="button"
                        aria-label={`Remove subtask ${subtask.title}`}
                        onClick={() =>
                          setNewTaskSubtasks((current) =>
                            current.filter((item) => item.id !== subtask.id),
                          )
                        }
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <footer className="team-modal__actions">
              <button
                type="button"
                className="team-modal__cancel"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="team-modal__submit"
                disabled={!newTitle.trim()}
              >
                <Icon name="plus" />
                Create task
              </button>
            </footer>
          </form>
        </div>
      )}
    </AppShell>
  );
}
