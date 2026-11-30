import { FormEvent, useState } from "react";
import { useTasks } from "../features/tasks/hooks/useTasks";
import {
  ImportanceGroupKey,
  PersonalViewMode,
  SubtaskItem,
  TaskFormPayload,
  TaskImportance,
  TaskItem,
  TaskStatus,
  TimeGroupKey,
} from "../features/tasks/types";
import {
  formatHeroDateHeading,
  getTodayDateString,
} from "../features/tasks/api";
import "./PersonalPage.css";

const IMPORTANCE_GROUPS: {
  key: ImportanceGroupKey;
  label: string;
  dotTone: "overdue" | "today" | "future";
}[] = [
  {
    key: "important_overdue",
    label: "Important & Overdue",
    dotTone: "overdue",
  },
  {
    key: "important_not_overdue",
    label: "Important & Not Overdue",
    dotTone: "today",
  },
  {
    key: "normal_overdue",
    label: "Normal & Overdue",
    dotTone: "overdue",
  },
  {
    key: "normal_not_overdue",
    label: "Normal & Not Overdue",
    dotTone: "future",
  },
];

const TIME_GROUPS: {
  key: TimeGroupKey;
  label: string;
  dotTone: "overdue" | "today";
}[] = [{ key: "all", label: "Open Tasks", dotTone: "today" }];

const HOURS_24 = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, "0"),
);
const MINUTES_60 = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, "0"),
);

export function PersonalPage({ onSignOut }: { onSignOut: () => void }) {
  const {
    tasks,
    organizedLists,
    stats,
    status,
    errorMessage,
    viewMode,
    setViewMode,
    reload,
    changeTaskStatus,
    toggleTaskCompleted,
    toggleTaskImportance,
    toggleSubtaskCompleted,
    addTask,
    addQuickTask,
    updateTask,
    deleteTask,
  } = useTasks();

  const [quickTitle, setQuickTitle] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({
    important_overdue: false,
    important_not_overdue: false,
    normal_overdue: false,
    normal_not_overdue: false,
    time_overdue: false,
    time_not_overdue: false,
    completed_section: false,
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  const todayPercent =
    stats.todayTotal > 0
      ? Math.round((stats.todayCompleted / stats.todayTotal) * 100)
      : 0;

  function handleQuickAddSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    void addQuickTask(quickTitle, "normal", getTodayDateString());
    setQuickTitle("");
  }

  function toggleGroup(groupKey: string) {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  }

  function openCreateModal() {
    setEditingTask(null);
    setIsModalOpen(true);
  }

  function openEditModal(task: TaskItem) {
    setEditingTask(task);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingTask(null);
  }

  function handleModalSave(payload: TaskFormPayload) {
    if (editingTask) {
      void updateTask(editingTask.id, payload);
    } else {
      void addTask(payload);
    }
    closeModal();
  }

  return (
    <div className="personal-layout">
      {/* ================= LEFT SIDEBAR ================= */}
      <aside className="pf-sidebar" aria-label="Primary Sidebar">
        <div>
          <div className="pf-brand">
            <div className="pf-brand__logo" aria-hidden="true">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <div className="pf-brand__info">
              <span className="pf-brand__name">PulseFlow</span>
              <span className="pf-brand__workspace">Personal Workspace</span>
            </div>
          </div>

          <button
            type="button"
            className="pf-new-task-btn"
            onClick={openCreateModal}
          >
            <span aria-hidden="true">+</span>
            <span className="pf-new-task-btn__text">New Task</span>
          </button>

          <nav className="pf-nav-group" aria-label="Main Menu">
            <p className="pf-nav-label">Main Menu</p>
            <ul className="pf-nav-list">
              <li>
                <button
                  type="button"
                  className="pf-nav-item pf-nav-item--active"
                  aria-current="page"
                >
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9 12l2 2 4-4" />
                    </svg>
                    <span className="pf-nav-item__text">My Tasks</span>
                  </span>
                  <span className="pf-nav-badge">{stats.total}</span>
                </button>
              </li>
              <li>
                <button type="button" className="pf-nav-item">
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <span className="pf-nav-item__text">Calendar</span>
                  </span>
                </button>
              </li>
              <li>
                <button type="button" className="pf-nav-item">
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                    <span className="pf-nav-item__text">Team</span>
                  </span>
                  <span className="pf-nav-badge">3</span>
                </button>
              </li>
              <li>
                <button type="button" className="pf-nav-item">
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span className="pf-nav-item__text">Profile</span>
                  </span>
                </button>
              </li>
            </ul>
          </nav>

          <button type="button" className="pf-nav-item" onClick={onSignOut}>
            Sign out
          </button>
          <nav className="pf-nav-group" aria-label="General">
            <p className="pf-nav-label">General</p>
            <ul className="pf-nav-list">
              <li>
                <button type="button" className="pf-nav-item">
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.4 1.15.17.03.34.05.51.05H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                    <span className="pf-nav-item__text">Settings</span>
                  </span>
                </button>
              </li>
              <li>
                <button type="button" className="pf-nav-item">
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    <span className="pf-nav-item__text">Help & Docs</span>
                  </span>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </aside>

      {/* ================= MAIN WORKSPACE ================= */}
      <div className="pf-main-wrapper">
        {/* Topbar */}
        <header className="pf-topbar">
          <div className="pf-topbar__actions">
            <button
              type="button"
              className="pf-icon-btn"
              aria-label="Notifications"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </button>
            <div className="pf-avatar" title="Personal User">
              U
            </div>
          </div>
        </header>

        <main className="pf-content">
          {/* Hero Header */}
          <section className="pf-hero" aria-labelledby="personal-page-title">
            <div>
              <h1 id="personal-page-title" className="pf-hero__title">
                {formatHeroDateHeading()}
              </h1>
              <p className="pf-hero__subtitle">
                {stats.todayTotal} tasks due today · {stats.overdue} overdue
                items need attention.
              </p>
            </div>
          </section>

          {/* View Mode */}
          <div className="pf-toolbar">
            <div className="pf-toolbar__left">
              <select
                className="pf-select-pill"
                aria-label="Switch personal list view"
                value={viewMode}
                onChange={(e) =>
                  setViewMode(e.target.value as PersonalViewMode)
                }
              >
                <option value="importance">View: Importance</option>
                <option value="time">View: Time</option>
              </select>
            </div>
          </div>

          {/* Statistics Cards */}
          <section className="pf-stats-grid" aria-label="Task Statistics">
            <article className="pf-stat-card">
              <div className="pf-stat-card__top">
                <span className="pf-stat-card__label">Due Today Completed</span>
                <span className="pf-stat-card__icon" aria-hidden="true">
                  ✓
                </span>
              </div>
              <div className="pf-stat-card__value-row">
                <span className="pf-stat-card__value">
                  {stats.todayCompleted}
                </span>
                <span className="pf-stat-card__sub">
                  / {stats.todayTotal} done
                </span>
                <span className="pf-stat-card__badge">{todayPercent}%</span>
              </div>
              <div className="pf-progress-track">
                <div
                  className="pf-progress-fill"
                  style={{ width: `${todayPercent}%` }}
                />
              </div>
            </article>

            <article className="pf-stat-card">
              <div className="pf-stat-card__top">
                <span className="pf-stat-card__label">Total Tasks</span>
                <span className="pf-stat-card__icon" aria-hidden="true">
                  ☰
                </span>
              </div>
              <div className="pf-stat-card__value-row">
                <span className="pf-stat-card__value">{stats.total}</span>
                <span className="pf-stat-card__sub">in workspace</span>
              </div>
              <p className="pf-stat-card__footnote">
                {stats.completed} completed overall
              </p>
            </article>

            <article className="pf-stat-card">
              <div className="pf-stat-card__top">
                <span className="pf-stat-card__label">Important Open</span>
                <span className="pf-stat-card__icon" aria-hidden="true">
                  ★
                </span>
              </div>
              <div className="pf-stat-card__value-row">
                <span className="pf-stat-card__value">
                  {stats.importantOpen}
                </span>
                <span className="pf-stat-card__sub">high focus</span>
              </div>
              <p className="pf-stat-card__footnote">
                {stats.inProgress} currently in progress
              </p>
            </article>

            <article className="pf-stat-card">
              <div className="pf-stat-card__top">
                <span className="pf-stat-card__label">Overdue Attention</span>
                <span
                  className="pf-stat-card__icon"
                  style={{ backgroundColor: "#fee2e2", color: "#dc2626" }}
                  aria-hidden="true"
                >
                  !
                </span>
              </div>
              <div className="pf-stat-card__value-row">
                <span className="pf-stat-card__value">{stats.overdue}</span>
                <span
                  className="pf-stat-card__sub"
                  style={{ color: "#dc2626" }}
                >
                  Critical items
                </span>
              </div>
              <p className="pf-stat-card__footnote">
                Prioritize overdue tasks first
              </p>
            </article>
          </section>

          {/* Quick Add + Add Task */}
          <div className="pf-quick-add-row">
            <form className="pf-quick-add" onSubmit={handleQuickAddSubmit}>
              <span
                style={{ color: "#94a3b8", fontWeight: 600 }}
                aria-hidden="true"
              >
                +
              </span>
              <input
                id="quick-add-input"
                type="text"
                className="pf-quick-add__input"
                placeholder="Quick add a personal task for today..."
                aria-label="Quick add a personal task"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
              />
              <button type="submit" className="pf-quick-add__btn">
                Quick Add
              </button>
            </form>

            <button
              type="button"
              className="pf-add-detail-btn"
              onClick={openCreateModal}
            >
              <span aria-hidden="true">+</span>
              <span>Add Task</span>
            </button>
          </div>

          {/* States */}
          {status === "loading" && (
            <div aria-live="polite">
              <div className="pf-skeleton" />
              <div className="pf-skeleton" />
              <div className="pf-skeleton" />
            </div>
          )}

          {status === "error" && (
            <div className="pf-state-box" role="alert">
              <p>{errorMessage}</p>
              <button
                type="button"
                className="pf-quick-add__btn"
                onClick={() => void reload()}
              >
                Retry
              </button>
            </div>
          )}

          {status === "ready" && tasks.length === 0 && (
            <div className="pf-state-box">
              <p>No personal tasks yet.</p>
            </div>
          )}

          {/* Task Groups */}
          {status === "ready" && tasks.length > 0 && (
            <>
              {viewMode === "importance"
                ? IMPORTANCE_GROUPS.map(({ key, label, dotTone }) => {
                    const items = organizedLists.importanceGroups[key];
                    if (items.length === 0) return null;
                    const isCollapsed = collapsedGroups[key];

                    return (
                      <section
                        key={key}
                        className="pf-task-group"
                        aria-labelledby={`group-heading-${key}`}
                      >
                        <button
                          type="button"
                          className="pf-group-header"
                          aria-expanded={!isCollapsed}
                          onClick={() => toggleGroup(key)}
                        >
                          <span
                            className={`pf-group-dot pf-group-dot--${dotTone}`}
                            aria-hidden="true"
                          />
                          <h2
                            id={`group-heading-${key}`}
                            className="pf-group-title"
                            style={{ margin: 0 }}
                          >
                            {label}
                          </h2>
                          <span className="pf-group-count">{items.length}</span>
                          <span style={{ color: "#64748b", fontSize: 12 }}>
                            {isCollapsed ? "▸" : "▾"}
                          </span>
                        </button>

                        {!isCollapsed && (
                          <div className="pf-task-list">
                            {items.map((task) => (
                              <TaskCardRow
                                key={task.id}
                                task={task}
                                onToggle={toggleTaskCompleted}
                                onChangeStatus={changeTaskStatus}
                                onToggleImportance={toggleTaskImportance}
                                onToggleSubtask={toggleSubtaskCompleted}
                                onEdit={openEditModal}
                                onDelete={deleteTask}
                              />
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  })
                : TIME_GROUPS.map(({ key, label, dotTone }) => {
                    const items = organizedLists.timeGroups[key];
                    if (items.length === 0) return null;
                    const groupKey = `time_${key}`;
                    const isCollapsed = collapsedGroups[groupKey];

                    return (
                      <section
                        key={groupKey}
                        className="pf-task-group"
                        aria-labelledby={`group-heading-${groupKey}`}
                      >
                        <button
                          type="button"
                          className="pf-group-header"
                          aria-expanded={!isCollapsed}
                          onClick={() => toggleGroup(groupKey)}
                        >
                          <span
                            className={`pf-group-dot pf-group-dot--${dotTone}`}
                            aria-hidden="true"
                          />
                          <h2
                            id={`group-heading-${groupKey}`}
                            className="pf-group-title"
                            style={{ margin: 0 }}
                          >
                            {label}
                          </h2>
                          <span className="pf-group-count">{items.length}</span>
                          <span style={{ color: "#64748b", fontSize: 12 }}>
                            {isCollapsed ? "▸" : "▾"}
                          </span>
                        </button>

                        {!isCollapsed && (
                          <div className="pf-task-list">
                            {items.map((task) => (
                              <TaskCardRow
                                key={task.id}
                                task={task}
                                onToggle={toggleTaskCompleted}
                                onChangeStatus={changeTaskStatus}
                                onToggleImportance={toggleTaskImportance}
                                onToggleSubtask={toggleSubtaskCompleted}
                                onEdit={openEditModal}
                                onDelete={deleteTask}
                              />
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  })}

              {/* Completed Section */}
              {organizedLists.doneTasks.length > 0 && (
                <section
                  className="pf-task-group"
                  aria-labelledby="group-heading-done"
                >
                  <button
                    type="button"
                    className="pf-group-header"
                    aria-expanded={!collapsedGroups.completed_section}
                    onClick={() => toggleGroup("completed_section")}
                  >
                    <span
                      className="pf-group-dot pf-group-dot--future"
                      aria-hidden="true"
                    />
                    <h2
                      id="group-heading-done"
                      className="pf-group-title"
                      style={{ margin: 0 }}
                    >
                      Completed
                    </h2>
                    <span className="pf-group-count">
                      {organizedLists.doneTasks.length}
                    </span>
                    <span style={{ color: "#64748b", fontSize: 12 }}>
                      {collapsedGroups.completed_section ? "▸" : "▾"}
                    </span>
                  </button>

                  {!collapsedGroups.completed_section && (
                    <div className="pf-task-list">
                      {organizedLists.doneTasks.map((task) => (
                        <TaskCardRow
                          key={task.id}
                          task={task}
                          onToggle={toggleTaskCompleted}
                          onChangeStatus={changeTaskStatus}
                          onToggleImportance={toggleTaskImportance}
                          onToggleSubtask={toggleSubtaskCompleted}
                          onEdit={openEditModal}
                          onDelete={deleteTask}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal Add / Edit Task */}
      {isModalOpen && (
        <TaskFormModal
          initialTask={editingTask}
          onClose={closeModal}
          onSave={handleModalSave}
        />
      )}
    </div>
  );
}

interface TaskCardRowProps {
  task: TaskItem;
  onToggle: (id: string) => void;
  onChangeStatus: (id: string, nextStatus: TaskStatus) => void;
  onToggleImportance: (id: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (id: string) => void;
}

function TaskCardRow({
  task,
  onToggle,
  onChangeStatus,
  onToggleImportance,
  onToggleSubtask,
  onEdit,
  onDelete,
}: TaskCardRowProps) {
  const [isSubtasksOpen, setIsSubtasksOpen] = useState(false);

  const isCompleted = task.status === "completed";
  const isImportant = task.importance === "important";

  const subtasks = task.subtasks ?? [];
  const hasSubtasks = subtasks.length > 0;
  const completedSubtasksCount = subtasks.filter((s) => s.completed).length;

  return (
    <article
      className={`pf-task-card ${isCompleted ? "pf-task-card--completed" : ""}`}
    >
      <button
        type="button"
        className={`pf-task-checkbox ${
          isCompleted ? "pf-task-checkbox--checked" : ""
        }`}
        aria-label={
          isCompleted
            ? `Mở lại công việc: ${task.title}`
            : `Đánh dấu hoàn thành: ${task.title}`
        }
        onClick={() => onToggle(task.id)}
      >
        {isCompleted && (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </button>

      <div className="pf-task-body">
        <h3 className="pf-task-title">{task.title}</h3>
        {task.description && <p className="pf-task-desc">{task.description}</p>}

        <div className="pf-task-meta">
          {/* UC-007: Chọn trực tiếp Todo / In progress / Done (kể cả mở lại task Done) */}
          <select
            className={`pf-status-select pf-status-select--${task.status}`}
            aria-label={`Trạng thái công việc: ${task.title}`}
            value={task.status}
            onChange={(e) =>
              onChangeStatus(task.id, e.target.value as TaskStatus)
            }
          >
            <option value="todo">Todo</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Done</option>
          </select>

          <button
            type="button"
            className={`pf-meta-item pf-meta-item--priority-${
              isImportant ? "high" : "none"
            }`}
            style={{
              background: "transparent",
              border: "none",
              padding: 0,
              cursor: "pointer",
            }}
            title="Nhấn để chuyển đổi Normal / Important"
            onClick={() => onToggleImportance(task.id)}
          >
            {isImportant ? "★ Important" : "☆ Normal"}
          </button>

          <span
            className={`pf-meta-item ${
              task.isOverdue ? "pf-meta-item--overdue" : ""
            }`}
          >
            ◷ {task.dueLabel}
          </span>

          {hasSubtasks && (
            <span className="pf-meta-item">
              ↳ {completedSubtasksCount}/{subtasks.length} subtasks
            </span>
          )}
        </div>

        {/* Subtask list xổ xuống khi bấm nút Chevron ở góc dưới phải */}
        {hasSubtasks && isSubtasksOpen && (
          <div className="pf-subtask-list">
            {subtasks.map((sub) => (
              <label key={sub.id} className="pf-subtask-item">
                <input
                  type="checkbox"
                  checked={sub.completed}
                  onChange={() => onToggleSubtask(task.id, sub.id)}
                />
                <span className={sub.completed ? "pf-subtask-item--done" : ""}>
                  {sub.title}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="pf-task-right-col">
        <div className="pf-task-actions">
          <button
            type="button"
            className="pf-task-edit-btn"
            aria-label={`Chỉnh sửa công việc: ${task.title}`}
            onClick={() => onEdit(task)}
          >
            Edit
          </button>
          <button
            type="button"
            className="pf-task-delete-btn"
            aria-label={`Xóa công việc: ${task.title}`}
            onClick={() => onDelete(task.id)}
          >
            Delete
          </button>
        </div>

        {hasSubtasks && (
          <button
            type="button"
            className={`pf-chevron-btn ${
              isSubtasksOpen ? "pf-chevron-btn--open" : ""
            }`}
            aria-expanded={isSubtasksOpen}
            aria-label={
              isSubtasksOpen
                ? "Thu gọn danh sách subtask"
                : "Mở rộng danh sách subtask"
            }
            onClick={() => setIsSubtasksOpen((prev) => !prev)}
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
        )}
      </div>
    </article>
  );
}

interface TaskFormModalProps {
  initialTask: TaskItem | null;
  onClose: () => void;
  onSave: (payload: TaskFormPayload) => void;
}

function TaskFormModal({ initialTask, onClose, onSave }: TaskFormModalProps) {
  const [title, setTitle] = useState(initialTask?.title ?? "");
  const [description, setDescription] = useState(
    initialTask?.description ?? "",
  );
  const [importance, setImportance] = useState<TaskImportance>(
    initialTask?.importance ?? "normal",
  );
  const [taskStatus, setTaskStatus] = useState<TaskStatus>(
    initialTask?.status ?? "todo",
  );
  const [dueDate, setDueDate] = useState<string>(
    initialTask ? (initialTask.dueDate ?? "") : getTodayDateString(),
  );

  const initialParts = (initialTask?.dueTime ?? "").split(":");
  const [dueHour, setDueHour] = useState<string>(
    initialParts.length === 2 ? initialParts[0] : "",
  );
  const [dueMinute, setDueMinute] = useState<string>(
    initialParts.length === 2 ? initialParts[1] : "",
  );

  const [subtasks, setSubtasks] = useState<SubtaskItem[]>(
    initialTask?.subtasks ?? [],
  );
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");

  function handleDateChange(nextDate: string) {
    setDueDate(nextDate);
    if (!nextDate) {
      setDueHour("");
      setDueMinute("");
    }
  }

  function handleHourChange(nextHour: string) {
    setDueHour(nextHour);
    if (nextHour && !dueMinute) {
      setDueMinute("00");
    } else if (!nextHour) {
      setDueMinute("");
    }
  }

  function handleClearTime() {
    setDueHour("");
    setDueMinute("");
  }

  function handleAddSubtask() {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `sub-${Date.now()}`, title: trimmed, completed: false },
    ]);
    setNewSubtaskTitle("");
  }

  function handleRemoveSubtask(subId: string) {
    setSubtasks((prev) => prev.filter((s) => s.id !== subId));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) return;
    const composedDueTime =
      dueDate && dueHour !== "" ? `${dueHour}:${dueMinute || "00"}` : null;

    onSave({
      title,
      description,
      status: taskStatus,
      importance,
      dueDate: dueDate ? dueDate : null,
      dueTime: composedDueTime,
      subtasks,
    });
  }

  return (
    <div
      className="pf-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="pf-modal">
        <header className="pf-modal__header">
          <h2 id="task-modal-title" className="pf-modal__title">
            {initialTask ? "Edit Task" : "Add New Task"}
          </h2>
          <button
            type="button"
            className="pf-modal__close"
            aria-label="Đóng hộp thoại"
            onClick={onClose}
          >
            ✕
          </button>
        </header>

        <form className="pf-modal-form" onSubmit={handleSubmit}>
          <div className="pf-modal__body">
            <div className="pf-form-group">
              <label htmlFor="task-title-input" className="pf-form-label">
                Task Title <span className="pf-required-star">*</span>
              </label>
              <input
                id="task-title-input"
                type="text"
                className="pf-form-input"
                placeholder="e.g., Review Q4 design specifications"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="pf-form-group">
              <label htmlFor="task-desc-input" className="pf-form-label">
                Description
              </label>
              <textarea
                id="task-desc-input"
                className="pf-form-textarea"
                placeholder="Optional notes or details..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="pf-form-row">
              <div className="pf-form-group">
                <label
                  htmlFor="task-importance-select"
                  className="pf-form-label"
                >
                  Importance
                </label>
                <select
                  id="task-importance-select"
                  className="pf-form-select"
                  value={importance}
                  onChange={(e) =>
                    setImportance(e.target.value as TaskImportance)
                  }
                >
                  <option value="normal">Normal</option>
                  <option value="important">Important</option>
                </select>
              </div>

              <div className="pf-form-group">
                <label htmlFor="task-status-select" className="pf-form-label">
                  Status
                </label>
                <select
                  id="task-status-select"
                  disabled={!initialTask}
                  className="pf-form-select"
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}
                >
                  <option value="todo">Todo</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Done</option>
                </select>
              </div>
            </div>

            <div className="pf-form-row">
              <div className="pf-form-group">
                <label htmlFor="task-due-input" className="pf-form-label">
                  Deadline Date
                </label>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    id="task-due-input"
                    type="date"
                    className="pf-form-input"
                    style={{ flex: 1 }}
                    value={dueDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                  />
                  {dueDate && (
                    <button
                      type="button"
                      className="pf-btn-secondary"
                      onClick={() => handleDateChange("")}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="pf-form-group">
                <label htmlFor="task-hour-select" className="pf-form-label">
                  Deadline Time
                </label>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <select
                    id="task-hour-select"
                    aria-label="Deadline hour"
                    className="pf-form-select"
                    style={{ flex: 1 }}
                    disabled={!dueDate}
                    value={dueHour}
                    onChange={(e) => handleHourChange(e.target.value)}
                  >
                    <option value="">-- HH --</option>
                    {HOURS_24.map((h) => (
                      <option key={h} value={h}>
                        {h}h
                      </option>
                    ))}
                  </select>
                  <span style={{ fontWeight: 600, color: "#64748b" }}>:</span>
                  <select
                    id="task-minute-select"
                    aria-label="Deadline minute"
                    className="pf-form-select"
                    style={{ flex: 1 }}
                    disabled={!dueDate || dueHour === ""}
                    value={dueMinute}
                    onChange={(e) => setDueMinute(e.target.value)}
                  >
                    <option value="">-- MM --</option>
                    {MINUTES_60.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  {dueDate && dueHour !== "" && (
                    <button
                      type="button"
                      className="pf-btn-secondary"
                      onClick={handleClearTime}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Subtasks */}
            <div className="pf-form-group">
              <label htmlFor="new-subtask-input" className="pf-form-label">
                Subtasks ({subtasks.length})
              </label>
              <div className="pf-modal-subtask-add">
                <input
                  id="new-subtask-input"
                  type="text"
                  className="pf-form-input"
                  placeholder="Add a subtask step..."
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSubtask();
                    }
                  }}
                />
                <button
                  type="button"
                  className="pf-btn-secondary"
                  onClick={handleAddSubtask}
                >
                  Add
                </button>
              </div>

              {subtasks.length > 0 && (
                <div className="pf-modal-subtasks">
                  {subtasks.map((sub) => (
                    <div key={sub.id} className="pf-modal-subtask-row">
                      <span>{sub.title}</span>
                      <button
                        type="button"
                        className="pf-task-delete-btn"
                        onClick={() => handleRemoveSubtask(sub.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <footer className="pf-modal__footer">
            <button
              type="button"
              className="pf-btn-secondary"
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="pf-btn-primary">
              {initialTask ? "Save Changes" : "Create Task"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
