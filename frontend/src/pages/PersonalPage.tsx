import { FormEvent, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTasks } from "../features/tasks/hooks/useTasks";
import {
  ImportanceGroupKey,
  PersonalViewMode,
  TaskFormPayload,
  TaskItem,
  TimeGroupKey,
} from "../features/tasks/types";
import {
  formatHeroDateHeading,
  getTodayDateString,
} from "../features/tasks/api";
import { TaskCardRow } from "../features/tasks/components/TaskCardRow";
import { TaskFormModal } from "../features/tasks/components/TaskFormModal";
import { TaskDetailModal } from "../features/tasks/components/TaskDetailModal";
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

export interface PersonalPageProps {
  onSignOut: () => void;
}

export function PersonalPage({ onSignOut }: PersonalPageProps) {
  const navigate = useNavigate();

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
    time_all: false,
    completed_section: false,
  });

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);

  const detailTask = useMemo(() => {
    if (!detailTaskId) return null;
    return tasks.find((t) => t.id === detailTaskId) ?? null;
  }, [detailTaskId, tasks]);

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
    setIsFormModalOpen(true);
  }

  function openEditModal(task: TaskItem) {
    setEditingTask(task);
    setIsFormModalOpen(true);
  }

  function closeFormModal() {
    setIsFormModalOpen(false);
    setEditingTask(null);
  }

  function handleModalSave(payload: TaskFormPayload) {
    if (editingTask) {
      void updateTask(editingTask.id, payload);
    } else {
      void addTask(payload);
    }
    closeFormModal();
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
                <button
                  type="button"
                  className="pf-nav-item"
                  onClick={() => navigate("/groups")}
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
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                    <span className="pf-nav-item__text">Team</span>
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
        </div>
      </aside>

      {/* ================= MAIN WORKSPACE ================= */}
      <div className="pf-main-wrapper">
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

          {/* Toolbar: View Mode */}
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
                                onViewDetail={(t) => setDetailTaskId(t.id)}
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
                                onViewDetail={(t) => setDetailTaskId(t.id)}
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
                          onViewDetail={(t) => setDetailTaskId(t.id)}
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

      {/* Modal Add / Edit Personal Task */}
      {isFormModalOpen && (
        <TaskFormModal
          initialTask={editingTask}
          onClose={closeFormModal}
          onSave={handleModalSave}
        />
      )}

      {/* Modal Personal Task Detail */}
      {detailTask && (
        <TaskDetailModal
          task={detailTask}
          onClose={() => setDetailTaskId(null)}
          onToggleStatus={(id, next) => void changeTaskStatus(id, next)}
          onToggleImportance={(id) => void toggleTaskImportance(id)}
          onToggleSubtask={(id, subId) => void toggleSubtaskCompleted(id, subId)}
          onEdit={openEditModal}
          onDelete={(id) => void deleteTask(id)}
        />
      )}
    </div>
  );
}