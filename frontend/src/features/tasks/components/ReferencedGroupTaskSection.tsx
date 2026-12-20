import { useState } from "react";
import { TaskItem, TaskStatus } from "../types";
import type { GroupSummary } from "../hooks/useReferencedGroupTasks";
import "./ReferencedGroupTaskSection.css";

export interface ReferencedGroupTaskSectionProps {
  tasks: TaskItem[];
  totalCount: number;
  groups: GroupSummary[];
  loading?: boolean;
  selectedGroupId: string;
  searchQuery: string;
  hasActiveFilter: boolean;
  onSelectGroup: (groupId: string) => void;
  onSearchChange: (value: string) => void;
  onClearFilters: () => void;
  onChangeStatus: (taskId: string, nextStatus: TaskStatus) => void;
  onGoToGroupTask: (task: TaskItem) => void;
}

export function ReferencedGroupTaskSection({
  tasks,
  totalCount,
  groups,
  loading = false,
  selectedGroupId,
  searchQuery,
  hasActiveFilter,
  onSelectGroup,
  onSearchChange,
  onClearFilters,
  onChangeStatus,
  onGoToGroupTask,
}: ReferencedGroupTaskSectionProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const selectedGroupName =
    selectedGroupId === "all"
      ? null
      : (groups.find((g) => g.groupId === selectedGroupId)?.groupName ?? null);

  return (
    <section
      className="pf-ref-board"
      aria-labelledby="referenced-group-tasks-heading"
    >
      <div className="pf-ref-board__header">
        <button
          type="button"
          className="pf-group-header pf-ref-board__toggle"
          aria-expanded={!isCollapsed}
          onClick={() => setIsCollapsed((prev) => !prev)}
          title={
            isCollapsed
              ? "Expand Referenced Tasks"
              : "Collapse Referenced Tasks"
          }
        >
          <span className="pf-group-dot" aria-hidden="true" />
          <h2 id="referenced-group-tasks-heading" className="pf-group-title">
            Referenced Tasks
          </h2>
          <span className="pf-group-count">{tasks.length}</span>
          <span
            className={`pf-ref-board__caret ${isCollapsed ? "is-collapsed" : ""}`}
            aria-hidden="true"
          >
            ▾
          </span>
        </button>

        <div className="pf-ref-board__controls">
          <select
            className="pf-ref-board__group-select"
            aria-label="Filter tasks by team"
            value={selectedGroupId}
            onChange={(e) => onSelectGroup(e.target.value)}
          >
            <option value="all">All Teams</option>
            {groups.map((group) => (
              <option key={group.groupId} value={group.groupId}>
                {group.groupName} ({group.totalTasks})
              </option>
            ))}
          </select>

          <div className="pf-ref-board__search-wrap">
            <input
              type="search"
              className="pf-ref-board__search-input"
              aria-label="Search referenced group tasks"
              placeholder={
                selectedGroupName
                  ? `Search in ${selectedGroupName}...`
                  : "Search across all teams..."
              }
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="pf-ref-board__search-clear"
                aria-label="Clear search query"
                onClick={() => onSearchChange("")}
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      {!isCollapsed && (
        <div className="pf-ref-board__body">
          {loading ? (
            <div className="pf-ref-board__empty">Loading group tasks...</div>
          ) : tasks.length === 0 ? (
            <div className="pf-ref-board__empty">
              {totalCount === 0 ? (
                <span>Tasks created inside your teams will appear here.</span>
              ) : (
                <div className="pf-ref-board__empty-inner">
                  <span>
                    No tasks found
                    {selectedGroupName ? ` in "${selectedGroupName}"` : ""}
                    {searchQuery.trim()
                      ? ` matching "${searchQuery.trim()}"`
                      : ""}
                    .
                  </span>
                  {hasActiveFilter && (
                    <button
                      type="button"
                      className="pf-ref-board__reset-btn"
                      onClick={onClearFilters}
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="pf-task-list">
              {tasks.map((task) => {
                const isCompleted = task.status === "completed";
                const canEdit = task.groupReference?.canEdit !== false;
                const subtasks = task.subtasks ?? [];
                const completedSubtasks = subtasks.filter(
                  (s) => s.completed,
                ).length;

                return (
                  <article
                    key={task.id}
                    className={`pf-task-card ${
                      isCompleted ? "pf-task-card--completed" : ""
                    }`}
                  >
                    <button
                      type="button"
                      className={`pf-check ${isCompleted ? "pf-check--checked" : ""}`}
                      disabled={!canEdit}
                      aria-label={
                        isCompleted
                          ? `Mark "${task.title}" as incomplete`
                          : `Mark "${task.title}" as completed`
                      }
                      onClick={() =>
                        onChangeStatus(
                          task.id,
                          isCompleted ? "todo" : "completed",
                        )
                      }
                    >
                      {isCompleted ? "✓" : ""}
                    </button>

                    <div className="pf-task-body">
                      <div className="pf-ref-board__title-row">
                        <span className="pf-ref-board__team-pill">
                          {task.groupReference?.groupName ?? "Team"}
                        </span>
                        <button
                          type="button"
                          className="pf-ref-board__title-btn"
                          onClick={() => onGoToGroupTask(task)}
                        >
                          <h3 className="pf-task-title">{task.title}</h3>
                        </button>
                      </div>

                      {task.description && (
                        <p className="pf-task-desc">{task.description}</p>
                      )}

                      <div className="pf-task-meta">
                        <select
                          className={`pf-status-select pf-status-select--${task.status}`}
                          aria-label={`Status for ${task.title}`}
                          disabled={!canEdit}
                          value={task.status}
                          onChange={(e) =>
                            onChangeStatus(
                              task.id,
                              e.target.value as TaskStatus,
                            )
                          }
                        >
                          <option value="todo">Todo</option>
                          <option value="in_progress">In progress</option>
                          <option value="completed">Done</option>
                        </select>

                        {task.groupReference?.assigneeName && (
                          <span className="pf-meta-item">
                            👤 {task.groupReference.assigneeName}
                          </span>
                        )}

                        <span
                          className={`pf-meta-item ${
                            task.isOverdue && !isCompleted
                              ? "pf-meta-item--overdue"
                              : ""
                          }`}
                        >
                          ◷ {task.dueLabel}
                        </span>

                        {subtasks.length > 0 && (
                          <span className="pf-meta-item">
                            ↳ {completedSubtasks}/{subtasks.length} subtasks
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pf-task-actions">
                      <button
                        type="button"
                        className="pf-ref-board__open-btn"
                        onClick={() => onGoToGroupTask(task)}
                      >
                        Open in team →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}