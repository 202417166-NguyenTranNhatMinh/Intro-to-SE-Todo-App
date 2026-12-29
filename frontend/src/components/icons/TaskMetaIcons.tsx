import type { ReactNode } from "react";

function TaskMetaIcon({ children }: { children: ReactNode }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className="pf-task-meta-icon" aria-hidden="true">
      {children}
    </svg>
  );
}

export function ClockIcon() {
  return <TaskMetaIcon><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></TaskMetaIcon>;
}

export function CornerDownRightIcon() {
  return <TaskMetaIcon><path d="m15 10 5 5-5 5" /><path d="M4 4v7a4 4 0 0 0 4 4h12" /></TaskMetaIcon>;
}

export function FlagIcon() {
  return <TaskMetaIcon><path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528" /></TaskMetaIcon>;
}

export function ViewSettingsIcon() {
  return <TaskMetaIcon><path d="M3 6h10m4 0h4M3 12h4m4 0h10M3 18h8m4 0h6M15 3v6M9 9v6m4 0v6" /></TaskMetaIcon>;
}
