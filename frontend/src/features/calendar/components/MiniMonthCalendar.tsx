import { useEffect, useState } from "react";
import { formatMonthYearTitle, getMonthCalendarCells } from "../utils";

interface MiniMonthCalendarProps {
  selectedDate: string;
  todayStr: string;
  activeDates: Set<string>;
  onSelectDate: (dateStr: string) => void;
}

const DAY_HEADERS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function MiniMonthCalendar({
  selectedDate,
  todayStr,
  activeDates,
  onSelectDate,
}: MiniMonthCalendarProps) {
  const [displayMonth, setDisplayMonth] = useState(() => ({
    year: Number(selectedDate.slice(0, 4)),
    month0: Number(selectedDate.slice(5, 7)) - 1,
  }));

  useEffect(() => {
    const selYear = Number(selectedDate.slice(0, 4));
    const selMonth0 = Number(selectedDate.slice(5, 7)) - 1;
    setDisplayMonth((prev) =>
      prev.year === selYear && prev.month0 === selMonth0
        ? prev
        : { year: selYear, month0: selMonth0 },
    );
  }, [selectedDate]);

  function shiftMonth(delta: -1 | 1) {
    setDisplayMonth((prev) => {
      const next = prev.month0 + delta;
      const year = prev.year + Math.floor(next / 12);
      const month0 = ((next % 12) + 12) % 12;
      return { year, month0 };
    });
  }

  const cells = getMonthCalendarCells(displayMonth.year, displayMonth.month0);

  return (
    <section className="cal-widget-card" aria-label="Mini Month Calendar">
      <div className="cal-widget-card__header">
        <h3 className="cal-widget-card__title">
          {formatMonthYearTitle(displayMonth.year, displayMonth.month0)}
        </h3>
        <div className="cal-mini-nav">
          <button
            type="button"
            className="cal-arrow-btn"
            aria-label="Previous month"
            onClick={() => shiftMonth(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="cal-arrow-btn"
            aria-label="Next month"
            onClick={() => shiftMonth(1)}
          >
            ›
          </button>
        </div>
      </div>

      <div className="cal-mini-grid">
        {DAY_HEADERS.map((label) => (
          <div key={label} className="cal-mini-grid__weekday">
            {label}
          </div>
        ))}
        {cells.map((cell) => {
          const isSelected = cell.date === selectedDate;
          const isToday = cell.date === todayStr;
          const hasItems = activeDates.has(cell.date);
          return (
            <button
              key={cell.date}
              type="button"
              className={[
                "cal-mini-day",
                !cell.inCurrentMonth && "cal-mini-day--muted",
                isToday && !isSelected && "cal-mini-day--today",
                isSelected && "cal-mini-day--selected",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onSelectDate(cell.date)}
            >
              <span>{cell.dayNumber}</span>
              {hasItems && <i className="cal-mini-day__dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}
