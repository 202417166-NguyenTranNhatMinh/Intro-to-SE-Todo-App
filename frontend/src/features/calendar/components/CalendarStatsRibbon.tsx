import { CalendarStats } from "../types";

interface CalendarStatsRibbonProps {
  stats: CalendarStats;
}

export function CalendarStatsRibbon({ stats }: CalendarStatsRibbonProps) {
  const meetingBadge =
    stats.meetingMinutesToday > 180 ? "Heavy" : "Balanced";
  const bufferBadge =
    stats.bufferMinutesToday >= 60 ? "Healthy" : "Needs Break";

  return (
    <section className="cal-stats-ribbon" aria-label="Schedule Statistics">
      <article className="cal-stat-card">
        <div className="cal-stat-card__left">
          <div className="cal-stat-card__icon cal-stat-card__icon--blue" aria-hidden="true">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M12 2L3 7v6c0 5.25 3.83 10.15 9 11 5.17-.85 9-5.75 9-11V7l-9-5z" />
            </svg>
          </div>
          <div>
            <p className="cal-stat-card__label">DEEP WORK SCHEDULED</p>
            <div className="cal-stat-card__value-row">
              <span className="cal-stat-card__value">
                {stats.deepWorkHoursLabel}
              </span>
              <span className="cal-stat-card__sub">selected day</span>
            </div>
          </div>
        </div>
        <span className="cal-stat-pill cal-stat-pill--blue">
          {stats.deepWorkDeltaLabel}
        </span>
      </article>

      <article className="cal-stat-card">
        <div className="cal-stat-card__left">
          <div className="cal-stat-card__icon cal-stat-card__icon--sky" aria-hidden="true">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polygon points="23 7 16 12 23 17 23 7" />
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
          </div>
          <div>
            <p className="cal-stat-card__label">MEETING TIME</p>
            <div className="cal-stat-card__value-row">
              <span className="cal-stat-card__value">
                {stats.meetingHoursLabel}
              </span>
              <span className="cal-stat-card__sub">
                total ({stats.meetingCountToday}{" "}
                {stats.meetingCountToday === 1 ? "call" : "calls"})
              </span>
            </div>
          </div>
        </div>
        <span className="cal-stat-pill cal-stat-pill--sky">{meetingBadge}</span>
      </article>

      <article className="cal-stat-card">
        <div className="cal-stat-card__left">
          <div className="cal-stat-card__icon cal-stat-card__icon--violet" aria-hidden="true">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
              <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
              <line x1="6" y1="1" x2="6" y2="4" />
              <line x1="10" y1="1" x2="10" y2="4" />
              <line x1="14" y1="1" x2="14" y2="4" />
            </svg>
          </div>
          <div>
            <p className="cal-stat-card__label">BUFFER &amp; WELLNESS</p>
            <div className="cal-stat-card__value-row">
              <span className="cal-stat-card__value">
                {stats.bufferHoursLabel}
              </span>
              <span className="cal-stat-card__sub">allocated</span>
            </div>
          </div>
        </div>
        <span className="cal-stat-pill cal-stat-pill--violet">
          {bufferBadge}
        </span>
      </article>
    </section>
  );
}
