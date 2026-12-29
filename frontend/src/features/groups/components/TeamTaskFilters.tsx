import { MemberAvatar } from "./MemberAvatar";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { TeamNavigationIcon, ProfileNavigationIcon } from "../../../components/icons/AppShellIcons";
import { CheckIcon, ChevronDownIcon } from "../../../components/icons/PersonalPageIcons";
import type { GroupMember } from "../api";
import "./TeamTaskFilters.css";

type Option = { value: string; label: string; icon?: ReactNode };
type FilterProps = { label: string; value: string; options: Option[]; onChange: (value: string) => void };

function TaskFilter({ label, value, options, onChange }: FilterProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = options.find(option => option.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return <div className="team-filter" ref={root}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
    <button type="button" className="team-filter-trigger" aria-expanded={open} onClick={() => setOpen(!open)}>
      {label}: <strong>{selected.label}</strong><ChevronDownIcon />
    </button>
    {open && <div className="team-filter-menu" role="group" aria-label={label}>
      {options.map(option => <button key={option.value} type="button" aria-pressed={selected.value === option.value}
        onClick={() => {
          setOpen(false);
          trigger.current?.focus();
          if (option.value !== value) onChange(option.value);
        }}>
        {option.icon}<span className="team-filter-text">{option.label}</span>
        {option.value === selected.value && <CheckIcon />}
      </button>)}
    </div>}
  </div>;
}

export function TeamTaskFilters({ members, assignee, status, onMember, onStatus }: {
  members: GroupMember[];
  assignee: string;
  status: string;
  onMember: (value: string) => void;
  onStatus: (value: string) => void;
}) {
  return <div className="team-list-controls">
    <TaskFilter label="Member" value={assignee} onChange={onMember} options={[
      { value: "all", label: "All members", icon: <span className="team-filter-avatar"><TeamNavigationIcon /></span> },
      { value: "unassigned", label: "Unassigned", icon: <span className="team-filter-avatar is-empty"><ProfileNavigationIcon /></span> },
      ...members.map(member => ({ value: member.id, label: member.username ? "@" + member.username : member.displayName,
        icon: <MemberAvatar className="team-filter-avatar" member={member} /> })),
    ]} />
    <TaskFilter label="Status" value={status} onChange={onStatus} options={[
      { value: "all", label: "All statuses" }, { value: "TODO", label: "Todo" },
      { value: "IN_PROGRESS", label: "In progress" }, { value: "DONE", label: "Done" },
    ]} />
  </div>;
}
