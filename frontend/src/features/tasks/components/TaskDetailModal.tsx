import { TaskItem, TaskStatus } from "../types";

export interface TaskDetailModalProps {
  task: TaskItem;
  onClose: () => void;
  onToggleStatus?: (taskId: string, nextStatus: TaskStatus) => void;
  onToggleImportance?: (taskId: string) => void;
  onToggleSubtask?: (taskId: string, subtaskId: string) => void;
  onEdit?: (task: TaskItem) => void;
  onDelete?: (taskId: string) => void;
  onUnreference?: (taskId: string) => void;
}

export function TaskDetailModal({
  task,
  onClose,
  onToggleStatus,
  onToggleImportance,
  onToggleSubtask,
  onEdit,
  onDelete,
  onUnreference,
}: TaskDetailModalProps) {
  const isGroupRef = Boolean(task.groupReference);
  const canEdit = !isGroupRef || task.groupReference?.canEdit !== false;
  const subtasks = task.subtasks ?? [];
  const completedCount = subtasks.filter((s) => s.completed).length;

  function formatTimestamp(isoString: string) {
    try {
      return new Date(isoString).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return isoString;
    }
  }

  return (
    <div
      className="pf-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-detail-title"
      onClick={onClose}
    >
      <div
        className="pf-modal pf-detail-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="pf-modal__header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {isGroupRef ? (
              <span className="pf-source-badge pf-source-badge--group">
                Group Reference · {task.groupReference?.groupName}
              </span>
            ) : (
              <span className="pf-source-badge pf-source-badge--personal">
                Personal Task
              </span>
            )}
          </div>
          <button
            type="button"
            className="pf-modal__close"
            aria-label="Đóng chi tiết công việc"
            onClick={onClose}
          >
            ✕
          </button>
        </header>

        <div className="pf-modal__body">
          {/* Title & Description */}
          <div>
            <h2 id="task-detail-title" className="pf-detail-title">
              {task.title}
            </h2>
            {task.description ? (
              <p className="pf-detail-desc">{task.description}</p>
            ) : (
              <p className="pf-detail-desc pf-detail-desc--empty">
                No description provided.
              </p>
            )}
          </div>

          {/* Metadata Grid */}
          <div className="pf-detail-grid">
            <div className="pf-detail-field">
              <span className="pf-detail-label">Status</span>
              {onToggleStatus && canEdit ? (
                <select
                  className={`pf-status-select pf-status-select--${task.status}`}
                  value={task.status}
                  onChange={(e) =>
                    onToggleStatus(task.id, e.target.value as TaskStatus)
                  }
                >
                  <option value="todo">Todo</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Done</option>
                </select>
              ) : (
                <span className="pf-detail-value">
                  {task.status === "completed"
                    ? "Done"
                    : task.status === "in_progress"
                      ? "In progress"
                      : "Todo"}
                </span>
              )}
            </div>

            <div className="pf-detail-field">
              <span className="pf-detail-label">Importance</span>
              {onToggleImportance && !isGroupRef ? (
                <button
                  type="button"
                  className={`pf-detail-pill-btn ${
                    task.importance === "important"
                      ? "pf-detail-pill-btn--important"
                      : ""
                  }`}
                  onClick={() => onToggleImportance(task.id)}
                >
                  {task.importance === "important"
                    ? "★ Important"
                    : "☆ Normal"}
                </button>
              ) : (
                <span className="pf-detail-value">
                  {task.importance === "important"
                    ? "★ Important"
                    : "☆ Normal"}
                </span>
              )}
            </div>

            <div className="pf-detail-field">
              <span className="pf-detail-label">Deadline</span>
              <span
                className={`pf-detail-value ${
                  task.isOverdue ? "pf-meta-item--overdue" : ""
                }`}
              >
                ◷ {task.dueLabel} {task.isOverdue ? "(Overdue)" : ""}
              </span>
            </div>

            {isGroupRef && task.groupReference?.assigneeName && (
              <div className="pf-detail-field">
                <span className="pf-detail-label">Assignee</span>
                <span className="pf-detail-value">
                  {task.groupReference.assigneeName}
                </span>
              </div>
            )}

            {task.recurring?.enabled && (
              <div className="pf-detail-field">
                <span className="pf-detail-label">Recurring</span>
                <span className="pf-detail-value">
                  Every {task.recurring.interval}{" "}
                  {task.recurring.frequency === "daily"
                    ? "day(s)"
                    : task.recurring.frequency === "weekly"
                      ? "week(s)"
                      : "month(s)"}
                  {task.recurring.endDate
                    ? ` until ${task.recurring.endDate}`
                    : ""}
                </span>
              </div>
            )}
          </div>

          {/* Subtasks */}
          <div className="pf-detail-section">
            <div className="pf-detail-section__header">
              <span className="pf-form-label">
                Subtasks ({completedCount}/{subtasks.length})
              </span>
            </div>

            {subtasks.length === 0 ? (
              <p className="pf-detail-empty-sub">No subtasks attached.</p>
            ) : (
              <div className="pf-detail-subtask-list">
                {subtasks.map((sub) => (
                  <label key={sub.id} className="pf-subtask-item">
                    <input
                      type="checkbox"
                      checked={sub.completed}
                      disabled={!onToggleSubtask || !canEdit}
                      onChange={() => onToggleSubtask?.(task.id, sub.id)}
                    />
                    <span
                      className={sub.completed ? "pf-subtask-item--done" : ""}
                    >
                      {sub.title}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Timestamps */}
          <div className="pf-detail-timestamps">
            <span>Created: {formatTimestamp(task.createdAt)}</span>
            <span>Updated: {formatTimestamp(task.updatedAt)}</span>
          </div>
        </div>

        <footer className="pf-modal__footer" style={{ justifyContent: "space-between" }}>
          <div>
            {isGroupRef && onUnreference && (
              <button
                type="button"
                className="pf-task-delete-btn"
                onClick={() => {
                  onUnreference(task.id);
                  onClose();
                }}
              >
                Remove Reference
              </button>
            )}
            {!isGroupRef && onDelete && (
              <button
                type="button"
                className="pf-task-delete-btn"
                onClick={() => {
                  onDelete(task.id);
                  onClose();
                }}
              >
                Delete Task
              </button>
            )}
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            {!isGroupRef && onEdit && (
              <button
                type="button"
                className="pf-btn-secondary"
                onClick={() => {
                  onClose();
                  onEdit(task);
                }}
              >
                Edit Task
              </button>
            )}
            <button type="button" className="pf-btn-primary" onClick={onClose}>
              Close
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}