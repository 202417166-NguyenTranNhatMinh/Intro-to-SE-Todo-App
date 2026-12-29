import type { SubtaskItem } from "../types";

export function SubtaskRow({ subtask, onToggle }: { subtask: SubtaskItem; onToggle?: () => void }) {
  const title = <span className={subtask.completed ? "pf-subtask-item--done" : undefined}>{subtask.title}</span>;
  if (onToggle) {
    return <label className="pf-subtask-item">
      <input type="checkbox" checked={subtask.completed} onChange={onToggle} />
      {title}
    </label>;
  }

  const status = subtask.completed ? "Done" : subtask.status === "in_progress" ? "In progress" : "Todo";
  return <div className="pf-subtask-item pf-subtask-item--readonly">
    <span inert aria-hidden="true" className="pf-subtask-indicator">
      <input type="checkbox" checked={subtask.completed} readOnly />
    </span>
    {title}
    <span className={subtask.status === "in_progress" ? "pf-meta-item" : "pf-subtask-status-sr"}>{status}</span>
  </div>;
}
