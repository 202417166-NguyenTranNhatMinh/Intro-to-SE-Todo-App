import { DeadlineFields } from "../features/tasks/components/DeadlineFields";
import { PersonalOverview } from "../features/tasks/components/PersonalOverview";
import { PersonalViewPicker } from "../features/tasks/components/PersonalViewPicker";
import { ClockIcon, CornerDownRightIcon } from "../components/icons/TaskMetaIcons";
import { SubtaskRow } from "../features/tasks/components/SubtaskRow";
import { CheckIcon, ChevronDownIcon } from "../components/icons/PersonalPageIcons";
import { FormEvent, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import type { AuthUser } from "../features/auth/types";
import { useSharedTasks } from "../features/tasks/TasksContext";
import {
  ImportanceGroupKey,
  SubtaskItem,
  TaskFormPayload,
  TaskImportance,
  TaskItem,
  TaskStatus,
  TimeGroupKey,
} from "../features/tasks/types";
import {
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

export function PersonalPage({
  onSignOut,
  user,
}: {
  onSignOut: () => void;
  user?: AuthUser;
}) {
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
  } = useSharedTasks();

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
    <>
      <AppShell
        primaryActionLabel="New Task"
        onPrimaryAction={openCreateModal}
        taskCountBadge={stats.total}
        user={user}
        onSignOut={onSignOut}
      >
        <main className="pf-content">
          <PersonalOverview viewControl={<PersonalViewPicker value={viewMode} onChange={setViewMode} />} />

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
      </AppShell>

      {/* Modal Add / Edit Task */}
      {isModalOpen && (
        <TaskFormModal
          initialTask={editingTask}
          onClose={closeModal}
          onSave={handleModalSave}
        />
      )}
    </>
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
          <CheckIcon />
        )}
      </button>

      <div className="pf-task-body">
        <h3 className="pf-task-title">{task.title}</h3>
        {task.description && <p className="pf-task-desc">{task.description}</p>}

        <div className="pf-task-meta">
          {/* UC-011: Chọn trực tiếp Todo / In progress / Done (kể cả mở lại task Done) */}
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
            <ClockIcon /> {task.dueLabel}
          </span>

          {hasSubtasks && (
            <span className="pf-meta-item">
              <CornerDownRightIcon /> {completedSubtasksCount}/{subtasks.length} subtasks
            </span>
          )}
        </div>

        {/* Subtask list xổ xuống khi bấm nút Chevron ở góc dưới phải */}
        {hasSubtasks && isSubtasksOpen && (
          <div className="pf-subtask-list">
            {subtasks.map((sub) => (
              <SubtaskRow key={sub.id} subtask={sub} onToggle={() => onToggleSubtask(task.id, sub.id)} />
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
            <ChevronDownIcon />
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

export function TaskFormModal({ initialTask, onClose, onSave }: TaskFormModalProps) {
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

  const [dueTime, setDueTime] = useState(initialTask?.dueTime ?? "");

  const [subtasks, setSubtasks] = useState<SubtaskItem[]>(
    initialTask?.subtasks ?? [],
  );
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");

  function handleAddSubtask() {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    const subId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? `sub-${crypto.randomUUID()}`
        : `sub-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
    setSubtasks((prev) => [
      ...prev,
      { id: subId, title: trimmed, completed: false },
    ]);
    setNewSubtaskTitle("");
  }

  function handleRemoveSubtask(subId: string) {
    setSubtasks((prev) => prev.filter((s) => s.id !== subId));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) return;


    onSave({
      title,
      description,
      status: taskStatus,
      importance,
      dueDate: dueDate ? dueDate : null,
      dueTime: dueDate && dueTime ? dueTime : null,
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
      <div className="pf-modal task-editor">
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

            <DeadlineFields date={dueDate} time={dueTime} onDate={setDueDate} onTime={setDueTime} />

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
