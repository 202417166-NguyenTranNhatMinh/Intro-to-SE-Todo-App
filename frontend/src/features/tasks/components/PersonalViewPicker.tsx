import { useEffect, useId, useRef, useState } from "react";
import { ClockIcon, FlagIcon, ViewSettingsIcon } from "../../../components/icons/TaskMetaIcons";
import { CheckIcon, ChevronDownIcon } from "../../../components/icons/PersonalPageIcons";
import type { PersonalViewMode } from "../types";

const options = [
  { value: "importance", label: "Importance", description: "Group by priority level", Icon: FlagIcon },
  { value: "time", label: "Time", description: "Sort by deadline & date", Icon: ClockIcon },
] as const;

export function PersonalViewPicker({ value, onChange }: { value: PersonalViewMode; onChange: (mode: PersonalViewMode) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return <div className="pf-view-picker" ref={root}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => {
      if (event.key === "Escape" && open) { setOpen(false); trigger.current?.focus(); }
    }}>
    <button type="button" className="pf-view-trigger" ref={trigger}
      aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      <ViewSettingsIcon /><span>View: <strong>{value === "importance" ? "Importance" : "Time"}</strong></span><ChevronDownIcon />
    </button>
    <div id={id} hidden={!open} className="pf-view-options" role="group" aria-label="Personal list view">
      {options.map(({ value: mode, label, description, Icon }) => <button type="button" key={mode}
        aria-pressed={mode === value} onClick={() => {
          setOpen(false); trigger.current?.focus();
          if (mode !== value) onChange(mode);
        }}>
        <Icon /><span><strong>{label}</strong><small>{description}</small></span>
        {mode === value && <CheckIcon />}
      </button>)}
    </div>
  </div>;
}
