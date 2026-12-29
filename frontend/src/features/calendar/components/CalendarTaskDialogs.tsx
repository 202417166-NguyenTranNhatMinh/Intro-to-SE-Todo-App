import { OpenInTeam } from "../../groups/OpenInTeam";
import { useEffect } from "react";
import type { TaskItem } from "../../tasks/types";
import { formatLongDate } from "../utils";

interface DialogProps {
  onClose: () => void;
}

function Dialog({ title, onClose, children }: DialogProps & {
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div className="pf-modal-backdrop" onClick={onClose}>
      <section className="pf-modal cal-dialog" role="dialog" aria-modal="true"
        aria-label={title} onClick={(event) => event.stopPropagation()}>
        <header className="pf-modal__header">
          <h2 className="pf-modal__title">{title}</h2>
          <button type="button" className="pf-modal__close" aria-label="Close" onClick={onClose}>×</button>
        </header>
        {children}
      </section>
    </div>
  );
}

export function CalendarTaskDetails({ task, onClose }: DialogProps & { task: TaskItem }) {
  const status = task.status === "completed" ? "Done" : task.status === "in_progress" ? "In progress" : "Todo";
  return (
    <Dialog title="Task details" onClose={onClose}>
      <div className="cal-dialog__body">
        <h3 className="cal-detail-title">{task.title}</h3>
        <p className="cal-detail-description">{task.description || "No description"}</p>
        <dl className="cal-detail-grid">
          <div><dt>Status</dt><dd>{status}</dd></div>
          {task.groupReference ? <div><dt>Team</dt><dd>{task.groupReference.groupName}</dd></div> : <div><dt>Importance</dt><dd>{task.importance === "important" ? "Important" : "Normal"}</dd></div>}
          <div><dt>Deadline</dt><dd>{task.dueDate ? `${task.dueDate} · ${task.dueTime ?? "23:59"}` : "No deadline"}</dd></div>
        </dl>
        <div className="cal-detail-subtasks">
          <h4>Subtasks ({task.subtasks?.length ?? 0})</h4>
          {task.subtasks?.length ? <ul>{task.subtasks.map((subtask) => (
            <li key={subtask.id}><span aria-hidden="true">{subtask.completed ? "✓" : "○"}</span> {subtask.title}</li>
          ))}</ul> : <p>No subtasks</p>}
        </div>
        <p className="cal-detail-hint">{task.groupReference ? <OpenInTeam groupId={task.groupReference.groupId} /> : "To make changes, open My Tasks."}</p>
      </div>
    </Dialog>
  );
}

export function CalendarDayTasks({ date, hour, tasks, onClose, onSelectTask }: DialogProps & {
  date: string;
  hour?: number;
  tasks: TaskItem[];
  onSelectTask: (task: TaskItem) => void;
}) {
  const sortedTasks = [...tasks].sort((a, b) => (a.dueTime ?? "23:59").localeCompare(b.dueTime ?? "23:59"));
  return (
    <Dialog title={`${formatLongDate(date)}${hour === undefined ? "" : ` · ${String(hour).padStart(2, "0")}:00–${String(hour).padStart(2, "0")}:59`}`} onClose={onClose}>
      <div className="cal-dialog__body">
        <p className="cal-day-list__summary">{tasks.length} {tasks.length === 1 ? "task" : "tasks"} due</p>
        <div className="cal-day-list">{sortedTasks.map((task) => (
          <button type="button" key={task.id} className={`cal-day-list__item ${task.isOverdue ? "cal-task-overdue" : ""}`} onClick={() => onSelectTask(task)}>
            <span className="cal-day-list__time">{task.dueTime ?? "23:59"}</span>
            <span className="cal-day-list__title">{task.title}</span>
            <span className="cal-day-list__status">{task.status === "completed" ? "Done" : task.status === "in_progress" ? (task.isOverdue ? "In progress · Overdue" : "In progress") : task.isOverdue ? "Overdue" : "Todo"}</span>
          </button>
        ))}</div>
      </div>
    </Dialog>
  );
}
