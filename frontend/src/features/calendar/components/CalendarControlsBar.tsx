import { CalendarViewMode, TimeBlockCategory } from "../types";
import { formatRangeHeading } from "../utils";

interface CalendarControlsBarProps {
  taskOnly?: boolean;
  viewMode: CalendarViewMode;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  selectedDate: string;
  todayStr: string;
  onToday: () => void;
  onNavigate: (direction: -1 | 1) => void;
  categoryFilter: TimeBlockCategory | "all";
  onChangeCategoryFilter: (filter: TimeBlockCategory | "all") => void;
}

const VIEW_TABS: { key: CalendarViewMode; label: string }[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

export function CalendarControlsBar({
  taskOnly = false,
  viewMode,
  onChangeViewMode,
  selectedDate,
  todayStr,
  onToday,
  onNavigate,
  categoryFilter,
  onChangeCategoryFilter,
}: CalendarControlsBarProps) {
  return (
    <div className="cal-controls-bar">
      <div className="cal-controls-bar__top">
        <div
          className="cal-view-tabs"
          role="tablist"
          aria-label="Calendar view mode"
        >
          {VIEW_TABS.map((tab) => {
            const isActive = viewMode === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`cal-view-tab ${isActive ? "cal-view-tab--active" : ""}`}
                onClick={() => onChangeViewMode(tab.key)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {!taskOnly && <div className="cal-controls-bar__filters">
          <select
            className="cal-filter-select"
            aria-label="Filter blocks by category"
            value={categoryFilter}
            onChange={(e) =>
              onChangeCategoryFilter(e.target.value as TimeBlockCategory | "all")
            }
          >
            <option value="all">All Categories</option>
            <option value="deep_work">Deep Work / Focus</option>
            <option value="task">Scheduled Tasks</option>
            <option value="meeting">Meetings</option>
            <option value="habit">Personal Habits</option>
            <option value="wellness">Buffer &amp; Wellness</option>
          </select>
        </div>}
      </div>

      <div className="cal-controls-bar__bottom">
        <div className="cal-date-nav">
          <button
            type="button"
            className="cal-today-btn"
            onClick={onToday}
          >
            Today
          </button>
          <button
            type="button"
            className="cal-arrow-btn"
            aria-label="Previous period"
            onClick={() => onNavigate(-1)}
          >
            ‹
          </button>
          <h2 className="cal-range-title">
            {formatRangeHeading(viewMode, selectedDate, todayStr)}
          </h2>
          <button
            type="button"
            className="cal-arrow-btn"
            aria-label="Next period"
            onClick={() => onNavigate(1)}
          >
            ›
          </button>
        </div>

        {!taskOnly && <span className="cal-timezone-hint">
          Click any slot to create · Drag tasks or blocks to reschedule
        </span>}
      </div>
    </div>
  );
}
