import type { ReactNode } from "react";
import { useId } from "react";
import { useSharedTasks } from "../TasksContext";
import { formatHeroDateHeading } from "../api";

export function PersonalOverview({ viewControl }: { viewControl: ReactNode }) {
  const { stats } = useSharedTasks();
  const headingId = useId();
  const todayPercent =
    stats.todayTotal > 0
      ? Math.round((stats.todayCompleted / stats.todayTotal) * 100)
      : 0;

  return <>
    {/* Hero Header */}
    <section className="pf-hero" aria-labelledby={headingId}>
      <div>
        <h1 id={headingId} className="pf-hero__title">
          {formatHeroDateHeading()}
        </h1>
        <p className="pf-hero__subtitle">
          {stats.todayTotal} tasks due today · {stats.overdue} overdue
          items need attention.
        </p>
      </div>
    </section>

    {/* View Mode */}
    <div className="pf-toolbar">
      <div className="pf-toolbar__left">
        {viewControl}
      </div>
    </div>

    {/* Statistics Cards */}
    <section className="pf-stats-grid" aria-label="Task Statistics">
      <article className="pf-stat-card">
        <div className="pf-stat-card__top">
          <span className="pf-stat-card__label">Due Today Completed</span>
          <span className="pf-stat-card__icon" aria-hidden="true">
            ✓
          </span>
        </div>
        <div className="pf-stat-card__value-row">
          <span className="pf-stat-card__value">
            {stats.todayCompleted}
          </span>
          <span className="pf-stat-card__sub">
            / {stats.todayTotal} done
          </span>
          <span className="pf-stat-card__badge">{todayPercent}%</span>
        </div>
        <div className="pf-progress-track">
          <div
            className="pf-progress-fill"
            style={{ width: `${todayPercent}%` }}
          />
        </div>
      </article>

      <article className="pf-stat-card">
        <div className="pf-stat-card__top">
          <span className="pf-stat-card__label">Total Tasks</span>
          <span className="pf-stat-card__icon" aria-hidden="true">
            ☰
          </span>
        </div>
        <div className="pf-stat-card__value-row">
          <span className="pf-stat-card__value">{stats.total}</span>
          <span className="pf-stat-card__sub">in workspace</span>
        </div>
        <p className="pf-stat-card__footnote">
          {stats.completed} completed overall
        </p>
      </article>

      <article className="pf-stat-card">
        <div className="pf-stat-card__top">
          <span className="pf-stat-card__label">Important Open</span>
          <span className="pf-stat-card__icon" aria-hidden="true">
            ★
          </span>
        </div>
        <div className="pf-stat-card__value-row">
          <span className="pf-stat-card__value">
            {stats.importantOpen}
          </span>
          <span className="pf-stat-card__sub">high focus</span>
        </div>
        <p className="pf-stat-card__footnote">
          {stats.inProgress} currently in progress
        </p>
      </article>

      <article className="pf-stat-card">
        <div className="pf-stat-card__top">
          <span className="pf-stat-card__label">Overdue Attention</span>
          <span
            className="pf-stat-card__icon"
            style={{ backgroundColor: "light-dark(#fee2e2, #462630)", color: "light-dark(#dc2626, #fca5a5)" }}
            aria-hidden="true"
          >
            !
          </span>
        </div>
        <div className="pf-stat-card__value-row">
          <span className="pf-stat-card__value">{stats.overdue}</span>
          <span
            className="pf-stat-card__sub"
            style={{ color: "light-dark(#dc2626, #fca5a5)" }}
          >
            Critical items
          </span>
        </div>
        <p className="pf-stat-card__footnote">
          Prioritize overdue tasks first
        </p>
      </article>
    </section>

  </>;
}
