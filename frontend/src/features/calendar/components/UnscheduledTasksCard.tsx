import type { TaskItem } from "../../tasks/types";

interface UnscheduledTasksCardProps {
  tasks: TaskItem[];
  scheduledTaskIds: Set<string>;
  status: "loading" | "ready" | "error";
  errorMessage: string;
  onRetry: () => void;
  onQuickSchedule: (task: TaskItem) => void;
  onToggleTaskCompleted: (taskId: string) => void;
}

export function UnscheduledTasksCard({
  tasks,
  scheduledTaskIds,
  status,
  errorMessage,
  onRetry,
  onQuickSchedule,
  onToggleTaskCompleted,
}: UnscheduledTasksCardProps) {
  return (
    <section className="cal-widget-card" aria-label="Personal Tasks Backlog">
      <div className="cal-widget-card__header">
        <div>
          <h3 className="cal-widget-card__title">Personal Tasks to Block</h3>
          <p className="cal-widget-card__sub">
            Drag onto the timeline or click + Block
          </p>
        </div>
        <span className="pf-nav-badge">{tasks.length}</span>
      </div>

      {status === "loading" && (
        <p className="cal-widget-empty">Loading your tasks...</p>
      )}

      {status === "error" && (
        <div className="cal-widget-error">
          <p>{errorMessage}</p>
          <button type="button" className="pf-btn-secondary" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {status === "ready" && tasks.length === 0 && (
        <p className="cal-widget-empty">
          All personal tasks are completed or none created yet.
        </p>
      )}

      {status === "ready" && tasks.length > 0 && (
        <div className="cal-task-backlog">
          {tasks.map((task) => {
            const isScheduled = scheduledTaskIds.has(task.id);
            return (
              <div
                key={task.id}
                className="cal-backlog-item"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("application/x-pulseflow-task", task.id);
                  e.dataTransfer.effectAllowed = "copy";
                }}
              >
                <div className="cal-backlog-item__main">
                  <input
                    type="checkbox"
                    checked={task.status === "completed"}
                    aria-label={`Complete task ${task.title}`}
                    onChange={() => onToggleTaskCompleted(task.id)}
                  />
                  <div className="cal-backlog-item__copy">
                    <p className="cal-backlog-item__title">{task.title}</p>
                    <div className="cal-backlog-item__badges">
                      {task.importance === "important" && (
                        <span className="cal-mini-pill cal-mini-pill--red">
                          Important
                        </span>
                      )}
                      {isScheduled && (
                        <span className="cal-mini-pill cal-mini-pill--blue">
                          Blocked
                        </span>
                      )}
                      <span
                        className={`cal-backlog-item__due ${
                          task.isOverdue ? "cal-backlog-item__due--overdue" : ""
                        }`}
                      >
                        {task.dueLabel}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="cal-block-btn"
                  onClick={() => onQuickSchedule(task)}
                >
                  + Block
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
