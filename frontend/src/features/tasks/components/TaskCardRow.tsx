import { useState } from "react";
import { TaskItem, TaskStatus } from "../types";

export interface TaskCardRowProps {
  task: TaskItem;
  onToggle: (id: string) => void;
  onChangeStatus: (id: string, nextStatus: TaskStatus) => void;
  onToggleImportance: (id: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onViewDetail: (task: TaskItem) => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (id: string) => void;
}

export function TaskCardRow({
  task,
  onToggle,
  onChangeStatus,
  onToggleImportance,
  onToggleSubtask,
  onViewDetail,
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
        <div className="pf-ref-title-row">
          <button
            type="button"
            className="pf-task-title-btn"
            onClick={() => onViewDetail(task)}
          >
            <h3 className="pf-task-title">{task.title}</h3>
          </button>

          {task.recurring?.enabled && (
            <span className="pf-recurring-badge" title="Recurring task">
              ↻ {task.recurring.frequency}
            </span>
          )}
        </div>

        {task.description && <p className="pf-task-desc">{task.description}</p>}

        <div className="pf-task-meta">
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
            aria-label={`Xem chi tiết công việc: ${task.title}`}
            onClick={() => onViewDetail(task)}
          >
            Detail
          </button>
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