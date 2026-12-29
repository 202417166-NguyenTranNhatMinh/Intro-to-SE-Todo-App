import { ClockIcon, CornerDownRightIcon } from "../../../components/icons/TaskMetaIcons";
import { SubtaskRow } from "./SubtaskRow";
import { OpenInTeam } from "../../groups/OpenInTeam";
import { GroupTaskCard } from "../../groups/GroupTaskCard";
import { CheckIcon } from "../../../components/icons/PersonalPageIcons";
import { useState } from "react";
import type { TaskItem, TaskStatus } from "../types";
import type { ReactNode } from "react";
import "./ReferencedGroupTaskSection.css";

const statusLabels: Record<TaskStatus, string> = { todo: "Todo", in_progress: "In progress", completed: "Done" };

export interface ReferencedGroupTaskSectionProps {
  tasks: TaskItem[];
  totalCount: number;
  initialLoading: boolean;
  busy: boolean;
  filters: ReactNode;
}

export function ReferencedGroupTaskSection({
  tasks,
  totalCount,
  filters, initialLoading, busy,
}: ReferencedGroupTaskSectionProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [isCollapsed, setIsCollapsed] = useState(false);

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
              ? "Expand Assigned Tasks"
              : "Collapse Assigned Tasks"
          }
        >
          <span className="pf-group-dot" aria-hidden="true" />
          <h2 id="referenced-group-tasks-heading" className="pf-group-title">
            Assigned Tasks
          </h2>
          <span className="pf-group-count">{totalCount}</span>
          <span
            className={`pf-ref-board__caret ${isCollapsed ? "is-collapsed" : ""}`}
            aria-hidden="true"
          >
            ▾
          </span>
        </button>

        {filters}
      </div>

      {!isCollapsed && (
        <div className="pf-ref-board__body" aria-busy={busy}>
          {initialLoading ? (
            <div className="pf-ref-board__empty">Loading group tasks...</div>
          ) : tasks.length === 0 ? (
            <div className="pf-ref-board__empty">
              No assigned tasks found.
            </div>
          ) : (
            <div className="pf-task-list">
              {tasks.map((task) => {
                const isCompleted = task.status === "completed";
                const subtasks = task.subtasks ?? [];
                const completedSubtasks = subtasks.filter(
                  (s) => s.completed,
                ).length;

                return (
                  <GroupTaskCard key={task.id} title={task.title} description={task.description}
                    completed={isCompleted} expanded={Boolean(expanded[task.id])}
                    onExpand={subtasks.length ? () => setExpanded(old => ({ ...old, [task.id]: !old[task.id] })) : undefined}
                    titleBadge={<span className="pf-ref-board__team-pill">{task.groupReference?.groupName}</span>}
                    actions={task.groupReference && <OpenInTeam groupId={task.groupReference.groupId} />}
                    indicator={<span aria-hidden="true" className={`pf-task-checkbox ${isCompleted ? "pf-task-checkbox--checked" : ""}`}>{isCompleted && <CheckIcon />}</span>}
                    meta={<>
                      <span className={`pf-status-select pf-status-select--${task.status}`}>{statusLabels[task.status]}</span>
                      <span className="pf-meta-item group-task-assignee">{task.groupReference?.assigneeName}</span>
                      <span className={`pf-meta-item ${task.isOverdue ? "pf-meta-item--overdue" : ""}`}><ClockIcon /> {task.dueLabel}</span>
                      {subtasks.length > 0 && <span className="pf-meta-item"><CornerDownRightIcon /> {completedSubtasks}/{subtasks.length} subtasks</span>}
                    </>}>
                    {subtasks.length > 0 && expanded[task.id] && <div className="pf-subtask-list">
                      {subtasks.map(subtask => <SubtaskRow key={subtask.id} subtask={subtask} />)}
                    </div>}
                  </GroupTaskCard>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}