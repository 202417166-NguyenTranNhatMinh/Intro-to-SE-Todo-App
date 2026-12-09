import { FocusShieldIcon, FocusProgressRingIcon } from "../../../components/icons/FocusShieldCardIcons";
import { CalendarStats, FocusShieldSettings } from "../types";

interface FocusShieldCardProps {
  stats: CalendarStats;
  settings: FocusShieldSettings;
  onUpdateSettings: (partial: Partial<FocusShieldSettings>) => void;
}

const RING_RADIUS = 25;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function FocusShieldCard({
  stats,
  settings,
  onUpdateSettings,
}: FocusShieldCardProps) {
  const dashOffset =
    RING_CIRCUMFERENCE * (1 - Math.min(100, stats.focusTargetPercent) / 100);

  const targetHint =
    stats.focusTargetPercent >= 100
      ? "Daily Deep Work target achieved!"
      : stats.focusTargetPercent >= 75
        ? "Daily Deep Work target nearly met"
        : "Protect more blocks to reach goal";

  return (
    <section className="cal-widget-card" aria-label="Focus Shield">
      <div className="cal-widget-card__header">
        <div className="cal-widget-card__title-row">
          <FocusShieldIcon />
          <h3 className="cal-widget-card__title">Focus Shield</h3>
        </div>
        <span className="cal-stat-pill cal-stat-pill--blue">
          {settings.autoDeclineDeepWork ? "Active" : "Standby"}
        </span>
      </div>

      <div className="cal-focus-progress">
        <div className="cal-focus-ring" aria-hidden="true">
          <FocusProgressRingIcon radius={RING_RADIUS} circumference={RING_CIRCUMFERENCE} dashOffset={dashOffset} />
          <span className="cal-focus-ring__text">
            {stats.focusTargetPercent}%
          </span>
        </div>

        <div>
          <p className="cal-focus-progress__value">{stats.focusProgressText}</p>
          <p className="cal-focus-progress__desc">{targetHint}</p>
        </div>
      </div>

      <div className="cal-toggle-list">
        <div className="cal-toggle-row">
          <div>
            <p className="cal-toggle-row__title">Auto-decline during Deep Work</p>
            <p className="cal-toggle-row__sub">Warns on conflicting blocks</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.autoDeclineDeepWork}
            aria-label="Auto-decline during Deep Work"
            className={`cal-switch ${settings.autoDeclineDeepWork ? "cal-switch--on" : ""}`}
            onClick={() =>
              onUpdateSettings({
                autoDeclineDeepWork: !settings.autoDeclineDeepWork,
              })
            }
          >
            <span className="cal-switch__thumb" />
          </button>
        </div>

        <div className="cal-toggle-row">
          <div>
            <p className="cal-toggle-row__title">Slack Status Sync</p>
            <p className="cal-toggle-row__sub">Set to &quot;In the Zone&quot;</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.slackStatusSync}
            aria-label="Slack Status Sync"
            className={`cal-switch ${settings.slackStatusSync ? "cal-switch--on" : ""}`}
            onClick={() =>
              onUpdateSettings({ slackStatusSync: !settings.slackStatusSync })
            }
          >
            <span className="cal-switch__thumb" />
          </button>
        </div>
      </div>
    </section>
  );
}
