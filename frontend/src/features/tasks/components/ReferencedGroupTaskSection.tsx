import { TaskItem, TaskStatus } from "../types";

export interface ReferencedGroupTaskSectionProps {
  tasks: TaskItem[];
  hiddenCount: number;
  onOpenManageModal: () => void;
  onViewDetail: (task: TaskItem) => void;
  onChangeStatus: (taskId: string, nextStatus: TaskStatus) => void;
  onGoToGroupTask: (task: TaskItem) => void;
}

export function ReferencedGroupTaskSection({
  tasks,
  hiddenCount,
  onOpenManageModal,
  onViewDetail,
  onChangeStatus,
  onGoToGroupTask,
}: ReferencedGroupTaskSectionProps) {
  return (
    <section
      className="pf-ref-section"
      aria-labelledby="referenced-group-tasks-heading"
    >
      {/* Header gọn gàng chỉ với 1 nút Manage Board */}
      <div className="pf-ref-section__header">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="pf-group-dot pf-group-dot--group" aria-hidden="true" />
          <h2
            id="referenced-group-tasks-heading"
            className="pf-group-title"
            style={{ margin: 0 }}
          >
            Group Tasks Board
          </h2>
          <span className="pf-group-count pf-group-count--group">
            {tasks.length}
          </span>
        </div>

        <button
          type="button"
          className="pf-ref-add-btn"
          onClick={onOpenManageModal}
        >
          <span>Manage Board</span>
          {hiddenCount > 0 && (
            <span
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.22)",
                padding: "1px 7px",
                borderRadius: 999,
                fontSize: 11.5,
              }}
            >
              {hiddenCount} hidden
            </span>
          )}
        </button>
      </div>

      {/* Danh sách task hiển thị thoáng gọn */}
      {tasks.length === 0 ? (
        <div className="pf-ref-empty">
          No visible group tasks.{" "}
          {hiddenCount > 0
            ? `You have ${hiddenCount} hidden item(s) — click Manage Board to unhide.`
            : "New tasks added inside your groups will automatically appear here."}
        </div>
      ) : (
        <div className="pf-task-list">
          {tasks.map((task) => {
            const isCompleted = task.status === "completed";
            const canEdit = task.groupReference?.canEdit !== false;

            return (
              <article
                key={task.id}
                className={`pf-task-card pf-task-card--group-ref ${
                  isCompleted ? "pf-task-card--completed" : ""
                }`}
              >
                <div className="pf-ref-pin-icon" title="Synced from Group">
                  ⇄
                </div>

                <div className="pf-task-body">
                  <div className="pf-ref-title-row">
                    <span className="pf-source-badge pf-source-badge--group">
                      {task.groupReference?.groupName ?? "Group"}
                    </span>

                    <button
                      type="button"
                      className="pf-task-title-btn"
                      onClick={() => onViewDetail(task)}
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
                      aria-label={`Trạng thái task nhóm: ${task.title}`}
                      disabled={!canEdit}
                      value={task.status}
                      onChange={(e) =>
                        onChangeStatus(task.id, e.target.value as TaskStatus)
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
                        task.isOverdue ? "pf-meta-item--overdue" : ""
                      }`}
                    >
                      ◷ {task.dueLabel}
                    </span>
                  </div>
                </div>

                <div className="pf-task-actions">
                  <button
                    type="button"
                    className="pf-task-edit-btn"
                    onClick={() => onViewDetail(task)}
                  >
                    Detail
                  </button>

                  <button
                    type="button"
                    className="pf-ref-add-btn"
                    style={{ padding: "5px 10px" }}
                    title="Đi tới task này trong nhóm"
                    aria-label={`Đi tới task trong nhóm: ${task.title}`}
                    onClick={() => onGoToGroupTask(task)}
                  >
                    -&gt;
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}