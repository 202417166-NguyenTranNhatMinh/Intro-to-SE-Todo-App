import { FormEvent, ReactNode, useState } from "react";
import { getTodayDateString } from "../api";
import {
  RecurringConfig,
  RecurringFrequency,
  SubtaskItem,
  TaskFormPayload,
  TaskImportance,
  TaskItem,
  TaskStatus,
} from "../types";

const HOURS_24 = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, "0"),
);
const MINUTES_60 = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, "0"),
);

export interface TaskFormModalProps {
  initialTask: TaskItem | null;
  onClose: () => void;
  onSave: (payload: TaskFormPayload) => void;
  /** Slot dự phòng nếu thành viên phụ trách Recurring bàn giao UI component riêng */
  renderCustomRecurringUI?: (
    value: RecurringConfig,
    onChange: (next: RecurringConfig) => void,
  ) => ReactNode;
}

export function TaskFormModal({
  initialTask,
  onClose,
  onSave,
  renderCustomRecurringUI,
}: TaskFormModalProps) {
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

  const [recurring, setRecurring] = useState<RecurringConfig>(
    initialTask?.recurring ?? {
      enabled: false,
      frequency: "weekly",
      interval: 1,
      endDate: null,
    },
  );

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
      recurring: recurring.enabled ? recurring : null,
    });
  }

  const unitLabel =
    recurring.frequency === "daily"
      ? "day(s)"
      : recurring.frequency === "weekly"
        ? "week(s)"
        : "month(s)";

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
            {initialTask ? "Edit Personal Task" : "Create Personal Task"}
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

            {/* Recurring Task UI */}
            {renderCustomRecurringUI ? (
              renderCustomRecurringUI(recurring, setRecurring)
            ) : (
              <div className="pf-recurring-box">
                <label className="pf-recurring-toggle">
                  <input
                    type="checkbox"
                    checked={recurring.enabled}
                    onChange={(e) =>
                      setRecurring((prev) => ({
                        ...prev,
                        enabled: e.target.checked,
                      }))
                    }
                  />
                  <span>Repeat this task (Recurring)</span>
                </label>

                {recurring.enabled && (
                  <div className="pf-recurring-fields">
                    <div className="pf-form-group">
                      <label
                        htmlFor="recurring-freq-select"
                        className="pf-form-label"
                      >
                        Frequency
                      </label>
                      <select
                        id="recurring-freq-select"
                        className="pf-form-select"
                        value={recurring.frequency}
                        onChange={(e) =>
                          setRecurring((prev) => ({
                            ...prev,
                            frequency: e.target.value as RecurringFrequency,
                          }))
                        }
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>

                    <div className="pf-form-group">
                      <label
                        htmlFor="recurring-interval-input"
                        className="pf-form-label"
                      >
                        Every ({unitLabel})
                      </label>
                      <input
                        id="recurring-interval-input"
                        type="number"
                        min={1}
                        max={30}
                        className="pf-form-input"
                        value={recurring.interval}
                        onChange={(e) =>
                          setRecurring((prev) => ({
                            ...prev,
                            interval: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                      />
                    </div>

                    <div className="pf-form-group">
                      <label
                        htmlFor="recurring-end-input"
                        className="pf-form-label"
                      >
                        End Date (Optional)
                      </label>
                      <input
                        id="recurring-end-input"
                        type="date"
                        className="pf-form-input"
                        value={recurring.endDate ?? ""}
                        onChange={(e) =>
                          setRecurring((prev) => ({
                            ...prev,
                            endDate: e.target.value || null,
                          }))
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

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