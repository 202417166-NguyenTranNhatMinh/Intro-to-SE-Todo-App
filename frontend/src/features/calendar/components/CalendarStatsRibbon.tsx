import { DeepWorkIcon, MeetingIcon, WellnessIcon } from "../../../components/icons/CalendarStatsRibbonIcons";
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
            <DeepWorkIcon />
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
            <MeetingIcon />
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
            <WellnessIcon />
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
