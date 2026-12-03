import { useState } from "react";
import { FocusShieldSettings } from "../types";

interface ConnectedCalendarsCardProps {
  settings: FocusShieldSettings;
  onUpdateSettings: (partial: Partial<FocusShieldSettings>) => void;
}

export function ConnectedCalendarsCard({
  settings,
  onUpdateSettings,
}: ConnectedCalendarsCardProps) {
  const [manageMessage, setManageMessage] = useState(false);

  return (
    <section className="cal-widget-card" aria-label="Connected Calendars">
      <div className="cal-widget-card__header">
        <h3 className="cal-widget-card__title">Connected Calendars</h3>
        <button
          type="button"
          className="cal-link-btn"
          onClick={() => setManageMessage((prev) => !prev)}
        >
          {manageMessage ? "Done" : "Manage"}
        </button>
      </div>

      {manageMessage && (
        <p className="cal-widget-note">
          Toggle switches below to show or hide external calendar blocks on your
          timeline.
        </p>
      )}

      <div className="cal-account-list">
        <div className="cal-account-row">
          <div className="cal-account-row__info">
            <div className="cal-account-row__icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="17"
                  rx="3"
                  stroke="#2563eb"
                  strokeWidth="2"
                />
                <path d="M3 9h18" stroke="#2563eb" strokeWidth="2" />
                <text
                  x="12"
                  y="17"
                  textAnchor="middle"
                  fontSize="8"
                  fontWeight="700"
                  fill="#2563eb"
                >
                  G
                </text>
              </svg>
            </div>
            <div className="cal-account-row__text">
              <p className="cal-account-row__email">{settings.googleEmail}</p>
              <p className="cal-account-row__provider">
                <span
                  className={`cal-status-dot ${settings.connectedGoogle ? "cal-status-dot--on" : ""}`}
                />
                Google Calendar
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.connectedGoogle}
            aria-label="Toggle Google Calendar blocks"
            className={`cal-switch cal-switch--sm ${settings.connectedGoogle ? "cal-switch--on" : ""}`}
            onClick={() =>
              onUpdateSettings({ connectedGoogle: !settings.connectedGoogle })
            }
          >
            <span className="cal-switch__thumb" />
          </button>
        </div>

        <div className="cal-account-row">
          <div className="cal-account-row__info">
            <div className="cal-account-row__icon" aria-hidden="true">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#0f172a"
                strokeWidth="1.9"
              >
                <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
              </svg>
            </div>
            <div className="cal-account-row__text">
              <p className="cal-account-row__email">Personal iCloud</p>
              <p className="cal-account-row__provider">
                <span
                  className={`cal-status-dot ${settings.connectedIcloud ? "cal-status-dot--on" : ""}`}
                />
                Apple Calendar
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.connectedIcloud}
            aria-label="Toggle Apple Calendar blocks"
            className={`cal-switch cal-switch--sm ${settings.connectedIcloud ? "cal-switch--on" : ""}`}
            onClick={() =>
              onUpdateSettings({ connectedIcloud: !settings.connectedIcloud })
            }
          >
            <span className="cal-switch__thumb" />
          </button>
        </div>
      </div>
    </section>
  );
}
