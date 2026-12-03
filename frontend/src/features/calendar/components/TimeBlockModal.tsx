import { FormEvent, useEffect, useMemo, useState } from "react";
import type { TaskItem } from "../../tasks/types";
import {
  TimeBlockCategory,
  TimeBlockFormPayload,
  TimeBlockItem,
  TimeBlockPriority,
  TimeBlockSource,
} from "../types";
import {
  findOverlappingBlock,
  formatTime12h,
  parseTimeToMinutes,
} from "../utils";

interface TimeBlockModalProps {
  initialBlock: TimeBlockItem | null;
  prefill?: {
    date: string;
    startTime: string;
    endTime: string;
    linkedTask?: TaskItem | null;
  } | null;
  tasks: TaskItem[];
  existingBlocks: TimeBlockItem[];
  autoDeclineDeepWork: boolean;
  onClose: () => void;
  onSave: (
    payload: TimeBlockFormPayload,
    editingId?: string,
  ) => Promise<void> | void;
  onDelete?: (blockId: string) => Promise<void> | void;
}

const TIME_SLOTS_15M = Array.from({ length: 24 * 4 }, (_, idx) => {
  const mins = idx * 15;
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}`;
});

const END_TIME_SLOTS = [...TIME_SLOTS_15M, "23:59"];

export function TimeBlockModal({
  initialBlock,
  prefill,
  tasks,
  existingBlocks,
  autoDeclineDeepWork,
  onClose,
  onSave,
  onDelete,
}: TimeBlockModalProps) {
  const prefillTask = prefill?.linkedTask ?? null;

  const [linkedTaskId, setLinkedTaskId] = useState<string>(
    initialBlock?.linkedTaskId ?? prefillTask?.id ?? "",
  );
  const [title, setTitle] = useState<string>(
    initialBlock?.title ?? prefillTask?.title ?? "",
  );
  const [description, setDescription] = useState<string>(
    initialBlock?.description ?? prefillTask?.description ?? "",
  );
  const [date, setDate] = useState<string>(
    initialBlock?.date ?? prefill?.date ?? "",
  );
  const [startTime, setStartTime] = useState<string>(
    initialBlock?.startTime ?? prefill?.startTime ?? "09:00",
  );
  const [endTime, setEndTime] = useState<string>(
    initialBlock?.endTime ?? prefill?.endTime ?? "10:00",
  );
  const [category, setCategory] = useState<TimeBlockCategory>(
    initialBlock?.category ??
      (prefillTask
        ? prefillTask.importance === "important"
          ? "deep_work"
          : "task"
        : "deep_work"),
  );
  const [priority, setPriority] = useState<TimeBlockPriority>(
    initialBlock?.priority ??
      (prefillTask?.importance === "important" ? "high" : "normal"),
  );
  const [isProtected, setIsProtected] = useState<boolean>(
    initialBlock?.isProtected ?? (category === "deep_work"),
  );
  const [dndAuto, setDndAuto] = useState<boolean>(
    initialBlock?.dndAuto ?? (category === "deep_work"),
  );
  const [locationOrTag, setLocationOrTag] = useState<string>(
    initialBlock?.locationOrTag ?? (prefillTask ? "Personal Task" : ""),
  );
  const [participantsText, setParticipantsText] = useState<string>(
    initialBlock?.participantsText ?? "",
  );
  const [meetingUrl, setMeetingUrl] = useState<string>(
    initialBlock?.meetingUrl ?? "",
  );
  const [source, setSource] = useState<TimeBlockSource>(
    initialBlock?.source ?? "pulseflow",
  );
  const [error, setError] = useState<string>("");

  function handleSelectLinkedTask(taskId: string) {
    setLinkedTaskId(taskId);
    const chosen = tasks.find((t) => t.id === taskId);
    if (chosen) {
      if (!title.trim() || initialBlock === null) {
        setTitle(chosen.title);
      }
      if (!description.trim() && chosen.description) {
        setDescription(chosen.description);
      }
      if (chosen.importance === "important") {
        setPriority("high");
        setCategory("deep_work");
        setIsProtected(true);
      } else if (category !== "deep_work") {
        setCategory("task");
      }
      if (!locationOrTag.trim()) {
        setLocationOrTag("Personal Task");
      }
    }
  }

  function handleCategoryChange(nextCategory: TimeBlockCategory) {
    setCategory(nextCategory);
    if (nextCategory === "deep_work") {
      setIsProtected(true);
      setDndAuto(true);
    } else if (nextCategory === "meeting" || nextCategory === "wellness") {
      setIsProtected(false);
      setDndAuto(false);
    }
  }

  const invalidTimeRange =
    parseTimeToMinutes(endTime) <= parseTimeToMinutes(startTime);

  const overlapTarget = useMemo(() => {
    if (!date || invalidTimeRange) return null;
    return findOverlappingBlock(
      date,
      startTime,
      endTime,
      existingBlocks,
      initialBlock?.id,
    );
  }, [date, startTime, endTime, existingBlocks, initialBlock?.id, invalidTimeRange]);

  const protectedConflict =
    overlapTarget && overlapTarget.isProtected && autoDeclineDeepWork;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter a block title.");
      return;
    }
    if (!date) {
      setError("Please select a date.");
      return;
    }
    if (invalidTimeRange) {
      setError("End time must be after start time.");
      return;
    }
    const trimmedUrl = meetingUrl.trim();
    if (trimmedUrl && !/^https?:\/\//i.test(trimmedUrl)) {
      setError("Meeting URL must start with http:// or https://.");
      return;
    }
    setError("");
    try {
      await onSave(
        {
          title: title.trim(),
          description,
          date,
          startTime,
          endTime,
          category,
          priority,
          isProtected,
          dndAuto,
          locationOrTag,
          participantsText,
          meetingUrl: trimmedUrl,
          linkedTaskId: linkedTaskId || null,
          source,
        },
        initialBlock?.id,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save time block.",
      );
    }
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="pf-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="timeblock-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pf-modal">
        <header className="pf-modal__header">
          <h2 id="timeblock-modal-title" className="pf-modal__title">
            {initialBlock ? "Edit Time Block" : "Add Event / Focus Block"}
          </h2>
          <button
            type="button"
            className="pf-modal__close"
            aria-label="Close modal"
            onClick={onClose}
          >
            ✕
          </button>
        </header>

        <form className="pf-modal-form" onSubmit={handleSubmit}>
          <div className="pf-modal__body">
            <div className="pf-form-group">
              <label htmlFor="tb-task-link" className="pf-form-label">
                Link to Personal Task (optional)
              </label>
              <select
                id="tb-task-link"
                className="pf-form-select"
                value={linkedTaskId}
                onChange={(e) => handleSelectLinkedTask(e.target.value)}
              >
                <option value="">-- Standalone time block --</option>
                {tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title} ({task.dueLabel}
                    {task.status === "completed" ? " · Done" : ""})
                  </option>
                ))}
              </select>
            </div>

            <div className="pf-form-group">
              <label htmlFor="tb-title-input" className="pf-form-label">
                Block Title <span className="pf-required-star">*</span>
              </label>
              <input
                id="tb-title-input"
                type="text"
                className="pf-form-input"
                placeholder="e.g., Deep Work: Core Design System Specs"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="pf-form-row">
              <div className="pf-form-group">
                <label htmlFor="tb-category-select" className="pf-form-label">
                  Category
                </label>
                <select
                  id="tb-category-select"
                  className="pf-form-select"
                  value={category}
                  onChange={(e) =>
                    handleCategoryChange(e.target.value as TimeBlockCategory)
                  }
                >
                  <option value="deep_work">Deep Work / Focus Block</option>
                  <option value="task">Task Work Block</option>
                  <option value="meeting">Meeting / Sync</option>
                  <option value="habit">Personal Habit</option>
                  <option value="wellness">Buffer &amp; Wellness</option>
                </select>
              </div>

              <div className="pf-form-group">
                <label htmlFor="tb-priority-select" className="pf-form-label">
                  Priority
                </label>
                <select
                  id="tb-priority-select"
                  className="pf-form-select"
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as TimeBlockPriority)
                  }
                >
                  <option value="normal">Normal</option>
                  <option value="high">High Priority</option>
                </select>
              </div>
            </div>

            <div className="pf-form-row">
              <div className="pf-form-group">
                <label htmlFor="tb-date-input" className="pf-form-label">
                  Date <span className="pf-required-star">*</span>
                </label>
                <input
                  id="tb-date-input"
                  type="date"
                  className="pf-form-input"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div className="pf-form-group">
                <label htmlFor="tb-source-select" className="pf-form-label">
                  Calendar Account
                </label>
                <select
                  id="tb-source-select"
                  className="pf-form-select"
                  value={source}
                  onChange={(e) => setSource(e.target.value as TimeBlockSource)}
                >
                  <option value="pulseflow">PulseFlow Personal</option>
                  <option value="google">Google Calendar</option>
                  <option value="icloud">Apple iCloud</option>
                </select>
              </div>
            </div>

            <div className="pf-form-row">
              <div className="pf-form-group">
                <label htmlFor="tb-start-select" className="pf-form-label">
                  Start Time
                </label>
                <select
                  id="tb-start-select"
                  className="pf-form-select"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                >
                  {TIME_SLOTS_15M.map((slot) => (
                    <option key={slot} value={slot}>
                      {formatTime12h(slot)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pf-form-group">
                <label htmlFor="tb-end-select" className="pf-form-label">
                  End Time
                </label>
                <select
                  id="tb-end-select"
                  className="pf-form-select"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                >
                  {END_TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {formatTime12h(slot)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {overlapTarget && (
              <div
                className={`cal-modal-alert ${
                  protectedConflict
                    ? "cal-modal-alert--danger"
                    : "cal-modal-alert--warn"
                }`}
                role="status"
              >
                {protectedConflict
                  ? `Focus Shield warning: overlaps protected Deep Work block "${overlapTarget.title}" (${formatTime12h(overlapTarget.startTime)} – ${formatTime12h(overlapTarget.endTime)}).`
                  : `Overlaps "${overlapTarget.title}" (${formatTime12h(overlapTarget.startTime)} – ${formatTime12h(overlapTarget.endTime)}).`}
              </div>
            )}

            <div className="pf-form-row">
              <div className="pf-form-group">
                <label htmlFor="tb-tag-input" className="pf-form-label">
                  Context / Tag
                </label>
                <input
                  id="tb-tag-input"
                  type="text"
                  className="pf-form-input"
                  placeholder="e.g., PulseFlow / Web UI"
                  value={locationOrTag}
                  onChange={(e) => setLocationOrTag(e.target.value)}
                />
              </div>

              <div className="pf-form-group">
                <label htmlFor="tb-participants-input" className="pf-form-label">
                  Participants / Meet Link
                </label>
                <input
                  id="tb-participants-input"
                  type="text"
                  className="pf-form-input"
                  placeholder="e.g., With Marcus Vance"
                  value={participantsText}
                  onChange={(e) => setParticipantsText(e.target.value)}
                />
              </div>
            </div>

            {category === "meeting" && (
              <div className="pf-form-group">
                <label htmlFor="tb-meet-url" className="pf-form-label">
                  Meeting URL (optional)
                </label>
                <input
                  id="tb-meet-url"
                  type="url"
                  className="pf-form-input"
                  placeholder="https://meet.google.com/..."
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                />
              </div>
            )}

            <div className="pf-form-group">
              <label htmlFor="tb-desc-input" className="pf-form-label">
                Notes
              </label>
              <textarea
                id="tb-desc-input"
                className="pf-form-textarea"
                placeholder="Goals or focus checklist for this time block..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="cal-modal-checks">
              <label className="cal-modal-check">
                <input
                  type="checkbox"
                  checked={isProtected}
                  onChange={(e) => setIsProtected(e.target.checked)}
                />
                <span>Protected Focus Block</span>
              </label>
              <label className="cal-modal-check">
                <input
                  type="checkbox"
                  checked={dndAuto}
                  onChange={(e) => setDndAuto(e.target.checked)}
                />
                <span>Enable DND Active badge</span>
              </label>
            </div>

            {error && (
              <p className="cal-modal-alert cal-modal-alert--danger" role="alert">
                {error}
              </p>
            )}
          </div>

          <footer className="pf-modal__footer cal-modal-footer">
            {initialBlock && onDelete ? (
              <button
                type="button"
                className="pf-task-delete-btn cal-modal-delete"
                onClick={() => onDelete(initialBlock.id)}
              >
                Delete Block
              </button>
            ) : (
              <span />
            )}

            <div className="cal-modal-footer__right">
              <button
                type="button"
                className="pf-btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
              <button type="submit" className="pf-btn-primary">
                {initialBlock ? "Save Changes" : "Create Time Block"}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
