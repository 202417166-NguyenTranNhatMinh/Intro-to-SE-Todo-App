import { FormEvent, useState } from "react";
import { TimeSlotReminder } from "../types";

interface TimeSlotRemindersCardProps {
  reminders: TimeSlotReminder[];
  onToggleReminder: (id: string) => void;
  onAddReminder: (title: string) => void;
  onRemoveReminder: (id: string) => void;
}

export function TimeSlotRemindersCard({
  reminders,
  onToggleReminder,
  onAddReminder,
  onRemoveReminder,
}: TimeSlotRemindersCardProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    onAddReminder(draftTitle);
    setDraftTitle("");
    setIsAdding(false);
  }

  return (
    <section className="cal-widget-card" aria-label="Time-slot Reminders">
      <div className="cal-widget-card__header">
        <h3 className="cal-widget-card__title">Time-slot Reminders</h3>
        <button
          type="button"
          className="cal-icon-mini-btn"
          aria-label="Add reminder"
          onClick={() => setIsAdding((prev) => !prev)}
        >
          {isAdding ? "✕" : "+"}
        </button>
      </div>

      {isAdding && (
        <form className="cal-inline-form" onSubmit={handleSubmit}>
          <input
            type="text"
            className="pf-form-input"
            placeholder="Reminder note..."
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            autoFocus
          />
          <button type="submit" className="pf-btn-primary">
            Add
          </button>
        </form>
      )}

      <div className="cal-reminder-list">
        {reminders.length === 0 ? (
          <p className="cal-widget-empty">No time-slot reminders yet.</p>
        ) : (
          reminders.map((rem) => (
            <div key={rem.id} className="cal-reminder-row">
              <label className="cal-reminder-row__label">
                <input
                  type="checkbox"
                  checked={rem.completed}
                  onChange={() => onToggleReminder(rem.id)}
                />
                <span>
                  <span
                    className={`cal-reminder-row__title ${
                      rem.completed ? "cal-reminder-row__title--done" : ""
                    }`}
                  >
                    {rem.title}
                  </span>
                  <span
                    className={`cal-reminder-row__meta ${
                      rem.isHighlightMeta && !rem.completed
                        ? "cal-reminder-row__meta--blue"
                        : ""
                    }`}
                  >
                    {rem.metaLabel}
                  </span>
                </span>
              </label>
              <button
                type="button"
                className="cal-reminder-row__del"
                aria-label={`Remove reminder: ${rem.title}`}
                onClick={() => onRemoveReminder(rem.id)}
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
