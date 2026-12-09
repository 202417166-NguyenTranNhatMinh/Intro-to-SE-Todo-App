import { useEffect, useMemo, useRef, useState } from "react";
import type { TaskItem } from "../../tasks/types";
import { CalendarViewMode, TimeBlockCategory, TimeBlockItem } from "../types";
import {
  formatDurationCompact,
  formatLongDate,
  formatMinutes12h,
  formatTime12h,
  formatTimeRangeCompact,
  getBlockDurationMinutes,
  getMonthCalendarCells,
  getWeekDays,
  getWeekdayShort,
  layoutDayTimeBlocks,
  minutesToHHmm,
} from "../utils";

interface TimeBlockGridProps {
  taskOnly?: boolean;
  onEditTask?: (task: TaskItem) => void;
  onViewAllTasks?: (date: string, hour?: number) => void;
  viewMode: CalendarViewMode;
  selectedDate: string;
  todayStr: string;
  nowMinutes: number;
  blocks: TimeBlockItem[];
  tasks: TaskItem[];
  onSelectDate: (dateStr: string) => void;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  onCreateAtSlot: (dateStr: string, startTime: string) => void;
  onEditBlock: (block: TimeBlockItem) => void;
  onToggleBlockCompleted: (block: TimeBlockItem) => void;
  onMoveBlock: (blockId: string, nextDate: string, nextStartTime: string) => void;
  onDropTask: (taskId: string, date: string, startTime: string) => void;
  onToggleTaskCompleted: (taskId: string) => void;
}

const HOUR_HEIGHT = 96;
const HOURS_24 = Array.from({ length: 24 }, (_, idx) => idx);
const MONTH_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getCategoryLabel(category: TimeBlockCategory): string {
  switch (category) {
    case "deep_work":
      return "Focus Block";
    case "meeting":
      return "Meeting";
    case "habit":
      return "Habit";
    case "wellness":
      return "Wellness";
    case "task":
      return "Task Block";
  }
}

function renderCategoryIcon(category: TimeBlockCategory) {
  switch (category) {
    case "deep_work":
      return (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M12 2L4 6v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V6l-8-4z" />
        </svg>
      );
    case "meeting":
      return (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <polygon points="23 7 16 12 23 17 23 7" />
          <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
        </svg>
      );
    case "habit":
      return (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
    case "wellness":
      return (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
          <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
        </svg>
      );
    case "task":
      return (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M7 10h10M7 14h6" />
        </svg>
      );
  }
}

export function TimeBlockGrid({
  taskOnly = false,
  onEditTask,
  onViewAllTasks,
  viewMode,
  selectedDate,
  todayStr,
  nowMinutes,
  blocks,
  tasks,
  onSelectDate,
  onChangeViewMode,
  onCreateAtSlot,
  onEditBlock,
  onToggleBlockCompleted,
  onMoveBlock,
  onDropTask,
  onToggleTaskCompleted,
}: TimeBlockGridProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [dragPreview, setDragPreview] = useState<{
    date: string;
    minutes: number;
  } | null>(null);

  useEffect(() => {
    if (
      (viewMode === "week" || viewMode === "day") &&
      scrollRef.current
    ) {
      // Scroll smoothly to 07:30 AM on mode entry so 08:00 AM - 06:00 PM is centered.
      scrollRef.current.scrollTop = 7.5 * HOUR_HEIGHT;
    }
  }, [viewMode]);

  useEffect(() => {
    const clearDrag = () => setDragPreview(null);
    window.addEventListener("dragend", clearDrag);
    return () => window.removeEventListener("dragend", clearDrag);
  }, []);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskItem[]>();
    for (const task of tasks) {
      if (!task.dueDate) continue;
      const list = map.get(task.dueDate) ?? [];
      list.push(task);
      map.set(task.dueDate, list);
    }
    return map;
  }, [tasks]);

  const blocksByDate = useMemo(() => {
    const map = new Map<string, TimeBlockItem[]>();
    for (const block of blocks) {
      const list = map.get(block.date) ?? [];
      list.push(block);
      map.set(block.date, list);
    }
    return map;
  }, [blocks]);

  function getSnappedDropMinutes(
    e: React.DragEvent<HTMLDivElement>,
  ): number {
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = Math.max(0, e.clientY - rect.top);
    const halfHours = Math.floor(relY / (HOUR_HEIGHT / 2));
    return Math.max(0, Math.min(23 * 60 + 30, halfHours * 30));
  }

  function handleColumnDragOver(
    e: React.DragEvent<HTMLDivElement>,
    date: string,
  ) {
    e.preventDefault();
    const minutes = getSnappedDropMinutes(e);
    setDragPreview((prev) =>
      prev && prev.date === date && prev.minutes === minutes
        ? prev
        : { date, minutes },
    );
  }

  function handleColumnDrop(
    e: React.DragEvent<HTMLDivElement>,
    date: string,
  ) {
    e.preventDefault();
    const snappedMinutes = getSnappedDropMinutes(e);
    setDragPreview(null);
    const startTime = minutesToHHmm(snappedMinutes);
    const blockId = e.dataTransfer.getData("application/x-pulseflow-block");
    if (blockId) {
      onMoveBlock(blockId, date, startTime);
      return;
    }
    const taskId = e.dataTransfer.getData("application/x-pulseflow-task");
    if (taskId) {
      onDropTask(taskId, date, startTime);
    }
  }

  if (viewMode === "month") {
    const year = Number(selectedDate.slice(0, 4));
    const month0 = Number(selectedDate.slice(5, 7)) - 1;
    const cells = getMonthCalendarCells(year, month0);

    return (
      <div className="cal-surface-card" aria-label="Monthly calendar view">
        <div className="cal-month-header">
          {MONTH_HEADERS.map((label) => (
            <div key={label} className="cal-month-header__cell">
              {label}
            </div>
          ))}
        </div>

        <div className="cal-month-grid">
          {cells.map((cell) => {
            const dayBlocks = blocksByDate.get(cell.date) ?? [];
            const dayTasks = tasksByDate.get(cell.date) ?? [];
            const isToday = cell.date === todayStr;
            const isSelected = cell.date === selectedDate;
            const combinedCount = dayBlocks.length + dayTasks.length;

            return (
              <div
                key={cell.date}
                className={[
                  "cal-month-cell",
                  !cell.inCurrentMonth && "cal-month-cell--muted",
                  isSelected && "cal-month-cell--selected",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => onSelectDate(cell.date)}
                onDoubleClick={() => {
                  onSelectDate(cell.date);
                  onChangeViewMode("day");
                }}
              >
                <div className="cal-month-cell__top">
                  <span
                    className={`cal-month-cell__num ${
                      isToday ? "cal-month-cell__num--today" : ""
                    }`}
                  >
                    {cell.dayNumber}
                  </span>
                  {!taskOnly && <button
                    type="button"
                    className="cal-month-cell__add"
                    title="Add block on this day"
                    aria-label={`Add block on ${cell.date}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onCreateAtSlot(cell.date, "09:00");
                    }}
                  >
                    +
                  </button>}
                </div>

                <div className="cal-month-cell__items">
                  {dayBlocks.slice(0, 2).map((block) => (
                    <button
                      key={block.id}
                      type="button"
                      className={`cal-month-pill cal-month-pill--${block.category} ${
                        block.completed ? "cal-month-pill--done" : ""
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditBlock(block);
                      }}
                    >
                      <span>{formatTime12h(block.startTime).replace(":00 ", "")}</span>{" "}
                      <span>{block.title}</span>
                    </button>
                  ))}
                  {dayTasks.slice(0, Math.max(0, 3 - Math.min(2, dayBlocks.length))).map((task) => (
                    <div
                      key={task.id}
                      className={`cal-month-pill cal-month-pill--deadline ${
                        task.status === "completed" ? "cal-month-pill--done" : task.status === "in_progress" ? "cal-month-pill--in-progress" : ""
                      }`}
                      title={`Task deadline: ${task.title}`}
                      onClick={(event) => { event.stopPropagation(); onEditTask?.(task); }}
                    >
                      ⚑ {task.title}
                    </div>
                  ))}
                  {combinedCount > 3 && (
                    <div className="cal-month-cell__more">
                      <span>+{combinedCount - 3} more</span>
                      {taskOnly && <button type="button" className="cal-view-all" onClick={(event) => {
                        event.stopPropagation();
                        onViewAllTasks?.(cell.date);
                      }}>View all</button>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (viewMode === "schedule") {
    const allDatesSet = new Set<string>();
    blocks.forEach((b) => allDatesSet.add(b.date));
    tasks.forEach((t) => {
      if (t.dueDate) allDatesSet.add(t.dueDate);
    });
    const sortedDates = Array.from(allDatesSet).sort();

    return (
      <div className="cal-surface-card cal-schedule-list" aria-label="Agenda schedule view">
        {sortedDates.length === 0 ? (
          <div className="cal-empty-state">
            <p>{taskOnly ? "No tasks with deadlines yet." : "No time blocks or dated tasks scheduled yet."}</p>
            {!taskOnly && <button
              type="button"
              className="pf-btn-primary"
              onClick={() => onCreateAtSlot(selectedDate, "09:00")}
            >
              + Add Your First Time Block
            </button>}
          </div>
        ) : (
          sortedDates.map((dateStr) => {
            const dayBlocks = [...(blocksByDate.get(dateStr) ?? [])].sort((a, b) =>
              a.startTime.localeCompare(b.startTime),
            );
            const dayTasks = tasksByDate.get(dateStr) ?? [];
            const isToday = dateStr === todayStr;

            return (
              <section key={dateStr} className="cal-agenda-day">
                <header className="cal-agenda-day__header">
                  <div className="cal-agenda-day__heading">
                    {isToday && <span className="cal-stat-pill cal-stat-pill--blue">Today</span>}
                    <h3>{formatLongDate(dateStr)}</h3>
                  </div>
                  {!taskOnly && <button
                    type="button"
                    className="cal-link-btn"
                    onClick={() => onCreateAtSlot(dateStr, "09:00")}
                  >
                    + Add block
                  </button>}
                </header>

                <div className="cal-agenda-day__items">
                  {dayBlocks.map((block) => (
                    <article
                      key={block.id}
                      className={`cal-agenda-row cal-agenda-row--${block.category} ${
                        block.completed ? "cal-agenda-row--done" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={block.completed}
                        aria-label={`Mark ${block.title} complete`}
                        onChange={() => onToggleBlockCompleted(block)}
                      />
                      <span className="cal-agenda-row__time">
                        {formatTime12h(block.startTime)} – {formatTime12h(block.endTime)}
                      </span>
                      <div
                        className="cal-agenda-row__body"
                        onClick={() => onEditBlock(block)}
                      >
                        <p className="cal-agenda-row__title">{block.title}</p>
                        {block.locationOrTag && (
                          <span className="cal-agenda-row__meta">
                            {block.locationOrTag}
                          </span>
                        )}
                      </div>
                      <span className={`cal-cat-badge cal-cat-badge--${block.category}`}>
                        {getCategoryLabel(block.category)}
                      </span>
                      <button
                        type="button"
                        className="pf-task-edit-btn"
                        onClick={() => onEditBlock(block)}
                      >
                        Edit
                      </button>
                    </article>
                  ))}

                  {dayTasks.map((task) => (
                    <article
                      key={task.id}
                      className={`cal-agenda-row cal-agenda-row--deadline ${
                        task.status === "completed" ? "cal-agenda-row--done" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={task.status === "completed"}
                        aria-label={`Mark task ${task.title} complete`}
                        onChange={() => onToggleTaskCompleted(task.id)}
                      />
                      <span className="cal-agenda-row__time">
                        Due {task.dueTime ? formatTime12h(task.dueTime) : "11:59 PM"}
                      </span>
                      <div className="cal-agenda-row__body" onClick={() => onEditTask?.(task)}>
                        <p className="cal-agenda-row__title">{task.title}</p>
                        <span className="cal-agenda-row__meta">
                          Personal Task Deadline
                          {task.isOverdue ? " • Overdue" : ""}
                        </span>
                      </div>
                      <span className="cal-cat-badge cal-cat-badge--deadline">
                        Deadline
                      </span>
                    </article>
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>
    );
  }

  // Week or Day timeline grid
  const columns =
    viewMode === "day"
      ? [
          {
            date: selectedDate,
            dayShort: getWeekdayShort(selectedDate),
            dayNumber: Number(selectedDate.slice(8, 10)),
            isWeekend: false,
          },
        ]
      : getWeekDays(selectedDate);

  const showLiveLine = columns.some((col) => col.date === todayStr);
  const liveLineTopPx = Math.max(
    10,
    Math.min(
      HOURS_24.length * HOUR_HEIGHT - 10,
      (nowMinutes / 60) * HOUR_HEIGHT,
    ),
  );

  return (
    <div
      className="cal-surface-card cal-timeline-wrapper"
      aria-label={viewMode === "day" ? "Daily time-block grid" : "Weekly time-block grid"}
    >
      {/* Scrollable Hourly Canvas with Sticky Day Headers */}
      <div ref={scrollRef} className="cal-timeline-scroll">
        <div
          className={`cal-grid-header ${
            viewMode === "day" ? "cal-grid-header--day" : "cal-grid-header--week"
          }`}
        >
          <div className="cal-grid-header__gutter">
            <span>TIME (UTC+7)</span>
          </div>

          {columns.map((col) => {
            const isToday = col.date === todayStr;
            const isSelected = col.date === selectedDate;
            const dayTasks = tasksByDate.get(col.date) ?? [];

            return (
              <div
                key={col.date}
                className={[
                  "cal-grid-header__day",
                  isToday && "cal-grid-header__day--today",
                  isSelected && !isToday && "cal-grid-header__day--selected",
                  col.isWeekend && "cal-grid-header__day--weekend",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => onSelectDate(col.date)}
                onDoubleClick={() => {
                  onSelectDate(col.date);
                  onChangeViewMode("day");
                }}
              >
                <span className="cal-grid-header__dow">{col.dayShort}</span>
                <span
                  className={`cal-grid-header__num ${
                    isToday ? "cal-grid-header__num--today" : ""
                  }`}
                >
                  {col.dayNumber}
                </span>
                {dayTasks.length > 0 && (
                  <span
                    className="cal-grid-header__due-chip"
                    title={dayTasks.map((t) => t.title).join(", ")}
                  >
                    {dayTasks.length} due
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div
          className={`cal-timeline-canvas ${
            viewMode === "day"
              ? "cal-timeline-canvas--day"
              : "cal-timeline-canvas--week"
          }`}
          style={{ height: `${HOURS_24.length * HOUR_HEIGHT}px` }}
        >
          {/* Left Time Gutter */}
          <div className="cal-time-gutter">
            {HOURS_24.map((hour) => (
              <div
                key={hour}
                className="cal-time-gutter__label"
                style={{ height: `${HOUR_HEIGHT}px` }}
              >
                <span>{formatTime12h(minutesToHHmm(hour * 60))}</span>
              </div>
            ))}
          </div>

          {/* Day Columns */}
          {columns.map((col) => {
            const dayBlocks = blocksByDate.get(col.date) ?? [];
            const laidOut = layoutDayTimeBlocks(dayBlocks);
            const dayTasks = tasksByDate.get(col.date) ?? [];
            const isToday = col.date === todayStr;

            return (
              <div
                key={col.date}
                className={`cal-day-column ${
                  isToday ? "cal-day-column--today" : ""
                }`}
                onDragOver={taskOnly ? undefined : (e) => handleColumnDragOver(e, col.date)}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragPreview((prev) =>
                      prev?.date === col.date ? null : prev,
                    );
                  }
                }}
                onDrop={taskOnly ? undefined : (e) => handleColumnDrop(e, col.date)}
              >
                {/* Hour click slots */}
                {HOURS_24.map((hour) => (
                  <div
                    key={hour}
                    className={[
                      "cal-hour-slot",
                      hour % 2 === 0 && "cal-hour-slot--alt",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    style={{ height: `${HOUR_HEIGHT}px` }}
                    onClick={taskOnly ? undefined : () =>
                      onCreateAtSlot(col.date, minutesToHHmm(hour * 60))
                    }
                  />
                ))}

                {dragPreview && dragPreview.date === col.date && (
                  <div
                    className="cal-drop-preview"
                    style={{
                      top: `${(dragPreview.minutes / 60) * HOUR_HEIGHT}px`,
                      height: `${HOUR_HEIGHT}px`,
                    }}
                  >
                    <span>Drop at {formatMinutes12h(dragPreview.minutes)}</span>
                  </div>
                )}

                {HOURS_24.map((hour) => {
                  const hourTasks = dayTasks
                    .filter((task) => Number((task.dueTime ?? "23:59").slice(0, 2)) === hour)
                    .sort((a, b) => (a.dueTime ?? "23:59").localeCompare(b.dueTime ?? "23:59"));
                  if (!hourTasks.length) return null;
                  return (
                    <div key={hour} className="cal-hour-tasks" style={{ top: `${hour * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}>
                      {hourTasks.slice(0, 3).map((task) => (
                        <button type="button" key={task.id}
                          className={`cal-hour-task ${task.isOverdue ? "cal-deadline-marker--overdue" : ""} ${task.status === "completed" ? "cal-deadline-marker--done" : task.status === "in_progress" ? "cal-hour-task--in-progress" : ""}`}
                          title={`Task deadline: ${task.title} (${task.dueLabel})`}
                          onClick={() => onEditTask?.(task)}>
                          ⚑ {task.dueTime ?? "23:59"} · {task.title}
                        </button>
                      ))}
                      {hourTasks.length > 3 && <div className="cal-hour-tasks__more">
                        <span>+{hourTasks.length - 3} more</span>
                        <button type="button" onClick={() => onViewAllTasks?.(col.date, hour)}>View all</button>
                      </div>}
                    </div>
                  );
                })}

                {/* Time Block Cards */}
                {laidOut.map(({ block, startMinutes, endMinutes, columnIndex, columnCount }) => {
                  const topPx = (startMinutes / 60) * HOUR_HEIGHT;
                  const durationMin = endMinutes - startMinutes;
                  const heightPx = Math.max(
                    38,
                    (durationMin / 60) * HOUR_HEIGHT - 4,
                  );
                  const widthPct = 100 / columnCount;
                  const leftPct = columnIndex * widthPct;
                  const isRichDay = viewMode === "day" && heightPx >= 76;
                  const isNarrowCompact =
                    viewMode === "week" && columnCount > 1;
                  const safeMeetingUrl =
                    block.meetingUrl &&
                    /^https?:\/\//i.test(block.meetingUrl.trim())
                      ? block.meetingUrl.trim()
                      : null;

                  return (
                    <article
                      key={block.id}
                      draggable
                      title={`${block.title} (${formatTime12h(block.startTime)} – ${formatTime12h(block.endTime)})`}
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          "application/x-pulseflow-block",
                          block.id,
                        );
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => setDragPreview(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditBlock(block);
                      }}
                      className={[
                        "cal-block-card",
                        `cal-block-card--${block.category}`,
                        block.completed && "cal-block-card--completed",
                        viewMode === "week" && "cal-block-card--compact",
                        viewMode === "week" && heightPx >= 56 && "cal-block-card--tall",
                        isNarrowCompact && "cal-block-card--narrow",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      style={{
                        top: `${topPx + 2}px`,
                        height: `${heightPx}px`,
                        left: `calc(${leftPct}% + ${isNarrowCompact ? 2 : 4}px)`,
                        width: `calc(${widthPct}% - ${isNarrowCompact ? 4 : 8}px)`,
                      }}
                    >
                      <div className="cal-block-card__row">
                        <div className="cal-block-card__left">
                          <span
                            className={`cal-block-icon cal-block-icon--${block.category}`}
                            aria-hidden="true"
                          >
                            {renderCategoryIcon(block.category)}
                          </span>

                          <div className="cal-block-card__body">
                            <div className="cal-block-card__title-line">
                              <h4 className="cal-block-card__title">
                                {block.title}
                              </h4>

                              {viewMode === "day" && (
                                <div className="cal-block-card__pills">
                                  {block.priority === "high" && (
                                    <span className="cal-pill cal-pill--danger">
                                      <span className="cal-pill__dot" />
                                      High Priority
                                    </span>
                                  )}
                                  <span
                                    className={`cal-pill cal-pill--${block.category}`}
                                  >
                                    {getCategoryLabel(block.category)}
                                  </span>
                                  {block.dndAuto && (
                                    <span className="cal-pill cal-pill--dnd">
                                      DND Active
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <p className="cal-block-card__meta">
                              <span>
                                {viewMode === "week"
                                  ? formatTimeRangeCompact(
                                      block.startTime,
                                      block.endTime,
                                    )
                                  : `${formatTime12h(block.startTime)} – ${formatTime12h(block.endTime)}`}
                                {isRichDay
                                  ? ` (${formatDurationCompact(getBlockDurationMinutes(block))})`
                                  : ""}
                              </span>
                              {isRichDay && block.locationOrTag && (
                                <span> · {block.locationOrTag}</span>
                              )}
                              {isRichDay && block.participantsText && (
                                <span> · {block.participantsText}</span>
                              )}
                            </p>

                            {isRichDay && block.description && heightPx >= 108 && (
                              <p className="cal-block-card__desc">
                                {block.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div
                          className="cal-block-card__actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {viewMode === "day" && safeMeetingUrl && (
                            <a
                              href={safeMeetingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="cal-meet-btn"
                            >
                              Join via Meet
                            </a>
                          )}
                          <button
                            type="button"
                            className={`cal-block-check ${
                              block.completed ? "cal-block-check--done" : ""
                            }`}
                            title={
                              block.completed
                                ? "Mark incomplete"
                                : "Mark block completed"
                            }
                            aria-label={`Toggle completion for ${block.title}`}
                            onClick={() => onToggleBlockCompleted(block)}
                          >
                            {block.completed ? "✓" : ""}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })}

          {/* Live Current Time Indicator */}
          {showLiveLine && (
            <div
              className="cal-now-line"
              style={{ top: `${liveLineTopPx}px` }}
              aria-hidden="true"
            >
              <div className="cal-now-line__badge">
                <span>{formatMinutes12h(nowMinutes)}</span>
              </div>
              <div className="cal-now-line__dot" />
              <div className="cal-now-line__rule" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
