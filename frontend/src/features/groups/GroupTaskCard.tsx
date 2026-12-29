import type { ReactNode } from "react";
import { ChevronDownIcon } from "../../components/icons/PersonalPageIcons";

interface Props {
  title: string;
  titleBadge?: ReactNode;
  description?: string | null;
  completed: boolean;
  expanded: boolean;
  onExpand?: () => void;
  indicator: ReactNode;
  meta: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
}

export function GroupTaskCard({ title, titleBadge, description, completed, expanded, onExpand, indicator, meta, children, actions }: Props) {
  return <article className={`pf-task-card ${completed ? "pf-task-card--completed" : ""}`}>
    {indicator}
    <div className="pf-task-body">
      <div className="pf-ref-board__title-row"><h3 className="pf-task-title">{title}</h3>{titleBadge}</div>
      {description && <p className="pf-task-desc">{description}</p>}
      <div className="pf-task-meta">{meta}</div>
      {children}
    </div>
    <div className="pf-task-right-col">
      {actions}
      {onExpand && <button type="button" className={`pf-chevron-btn ${expanded ? "pf-chevron-btn--open" : ""}`}
        aria-expanded={expanded} aria-label={`${expanded ? "Collapse" : "Expand"} subtasks for ${title}`} onClick={onExpand}>
        <ChevronDownIcon />
      </button>}
    </div>
  </article>;
}
