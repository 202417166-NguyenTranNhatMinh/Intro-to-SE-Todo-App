import { GoogleCalendarIcon, IcloudIcon } from "../../../components/icons/ConnectedCalendarsCardIcons";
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
              <GoogleCalendarIcon />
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
              <IcloudIcon />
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
