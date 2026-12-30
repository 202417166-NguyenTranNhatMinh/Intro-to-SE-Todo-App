import { useId, useRef, useState } from "react";
import { ClockIcon } from "../../../components/icons/TaskMetaIcons";
import { addDays, addMonths, getWeekStartMonday } from "../../calendar/utils";
import { getTodayDateString } from "../api";
import "./DeadlineFields.css";

interface Props {
  date: string;
  time: string;
  onDate: (value: string) => void;
  onTime: (value: string) => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

function showPicker(panel: HTMLElement, anchor: HTMLElement) {
  panel.showPopover();
  const rect = anchor.getBoundingClientRect();
  const height = panel.offsetHeight;
  const top = rect.bottom + 6 + height <= window.innerHeight
    ? rect.bottom + 6 : Math.max(6, rect.top - height - 6);
  panel.style.top = top + "px";
  panel.style.left = Math.max(6, Math.min(rect.left, window.innerWidth - panel.offsetWidth - 6)) + "px";
}

interface DateFieldProps extends Pick<Props, "date" | "onDate"> {
  label: string;
  min?: string;
  max?: string;
}

export function DateField({ date, onDate, label, min, max }: DateFieldProps) {
  const calendar = useRef<HTMLDivElement>(null);
  const field = useId();
  const today = getTodayDateString();
  const outsideRange = (day: string) => Boolean((min && day < min) || (max && day > max));
  const initialDate = outsideRange(today) ? max || min || today : today;
  const [month, setMonth] = useState((date || initialDate).slice(0, 7) + "-01");
  const monday = getWeekStartMonday(month);

  function chooseDate(next: string) {
    onDate(next);
    calendar.current?.hidePopover();
  }

  return (
    <div className="pf-form-group">
      <label className="pf-form-label" htmlFor={field}>{label}</label>
      <button type="button" id={field} className="pf-form-input deadline-date" aria-haspopup="dialog"
        onClick={event => {
          setMonth((date || initialDate).slice(0, 7) + "-01");
          showPicker(calendar.current!, event.currentTarget);
        }}>
        {date ? date.split("-").reverse().join("/") : "dd/mm/yyyy"}
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v5m10-5v5M3 11h18" />
        </svg>
      </button>
      <div popover="auto" ref={calendar} className="deadline-panel" role="dialog" aria-label={label}>
        <div className="deadline-heading">
          <select aria-label="Month" value={Number(month.slice(5, 7))} onChange={e => setMonth(month.slice(0, 5) + pad(+e.target.value) + "-01")}>
            {Array.from({ length: 12 }, (_, i) => <option key={i} value={i+1}>{new Date(2000, i, 1).toLocaleString("en-GB", { month: "long" })}</option>)}
          </select>
          <input aria-label="Year" type="number" min="1" max="9999" key={month.slice(0, 4)}
            defaultValue={month.slice(0, 4)} onBlur={e => {
              const year = e.target.value;
              if (/^[0-9]{4}$/.test(year) && +year > 0) setMonth(year + month.slice(4));
              else e.target.value = month.slice(0, 4);
            }} />
          <button type="button" aria-label="Previous month" disabled={month === "0001-01-01"} onClick={() => setMonth(addMonths(month, -1))}>‹</button>
          <button type="button" aria-label="Next month" disabled={month === "9999-12-01"} onClick={() => setMonth(addMonths(month, 1))}>›</button>
        </div>
        <div className="deadline-grid">
          {["Mo","Tu","We","Th","Fr","Sa","Su"].map(day => <strong key={day}>{day}</strong>)}
          {Array.from({ length: 42 }, (_, i) => {
            const day = addDays(monday, i);
            return <button type="button" key={day} aria-label={day} aria-pressed={day === date}
              disabled={outsideRange(day)}
              aria-current={day === today ? "date" : undefined}
              className={day.slice(0, 7) === month.slice(0, 7) ? "" : "outside"}
              onClick={() => chooseDate(day)}>{Number(day.slice(8))}</button>;
          })}
        </div>
        <div className="deadline-actions">
          <button type="button" onClick={() => chooseDate("")}>Clear</button>
          <button type="button" disabled={outsideRange(today)} onClick={() => chooseDate(today)}>Today</button>
        </div>
      </div>
    </div>
  );
}

export function DeadlineFields({ date, time, onDate, onTime }: Props) {
  const calendar = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLDivElement>(null);
  const field = useId();
  const today = getTodayDateString();
  const [month, setMonth] = useState((date || today).slice(0, 7) + "-01");
  const monday = getWeekStartMonday(month);
  const [hour, minute] = (time || "00:00").split(":");
  const [typedTime, setTypedTime] = useState<string | null>(null);

  function chooseDate(next: string) {
    setTypedTime(null);
    onDate(next);
    if (!next) onTime("");

  }

  return <div className="deadline-fields">
    <DateField label="Deadline Date" date={date} onDate={chooseDate} />
    <div className="pf-form-group">
      <label className="pf-form-label" htmlFor={field + "-time"}>Deadline Time</label>
      <div className="deadline-time">
        <input className="pf-form-input" type="text" inputMode="numeric" id={field + "-time"} disabled={!date}
          placeholder="HH:mm" maxLength={5} pattern="([01][0-9]|2[0-3]):[0-5][0-9]" title="Use 24-hour time (HH:mm)"
          value={date ? typedTime ?? time : ""}
          onChange={event => {
            const raw = event.target.value;
            const value = /^\d{3,4}$/.test(raw) ? raw.slice(0, 2) + ":" + raw.slice(2) : raw;
            setTypedTime(value);
            if (!value || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) onTime(value);
          }}
          onBlur={event => {
            if (event.target.validity.valid) setTypedTime(null);
            else event.target.reportValidity();
          }} />
        <button type="button" disabled={!date} aria-label="Choose time" onClick={event => {
          const panel = clock.current!;
          setTypedTime(null);
          showPicker(panel, event.currentTarget.parentElement!);
          panel.querySelectorAll<HTMLElement>('[aria-pressed="true"]').forEach(item => {
            const list = item.parentElement!;
            list.scrollTop = item.offsetTop - (list.clientHeight - item.offsetHeight) / 2;
          });
        }}><ClockIcon /></button>
      </div>
      <div popover="auto" ref={clock} className="deadline-panel deadline-clock" role="dialog" aria-label="Choose hours and minutes">
        <div className="deadline-columns">
          {[24, 60].map((count, index) => <div key={count}>
            <strong>{index === 0 ? "Hours" : "Minutes"}</strong>
            <div className="deadline-scroll">
              {Array.from({ length: count }, (_, i) => <button type="button" key={i}
                aria-label={pad(i) + (index === 0 ? " hours" : " minutes")}
                aria-pressed={pad(i) === (index === 0 ? hour : minute)}
                onClick={() => onTime(index === 0 ? pad(i) + ":" + minute : hour + ":" + pad(i))}>{pad(i)}</button>)}
            </div>
          </div>)}
        </div>
        <div className="deadline-actions">
          <button type="button" onClick={() => { onTime(""); clock.current?.hidePopover(); }}>Clear</button>
          <button type="button" onClick={() => { if (!time) onTime("00:00"); clock.current?.hidePopover(); }}>Done</button>
        </div>
      </div>
    </div>
  </div>;
}
