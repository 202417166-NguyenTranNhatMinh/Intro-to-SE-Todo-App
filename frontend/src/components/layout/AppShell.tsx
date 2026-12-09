import { ReactNode, useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import type { AuthUser } from "../../features/auth/types";

interface AppShellProps {
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  taskCountBadge?: number;
  user?: AuthUser;
  onSignOut?: () => void;
  topbarLeft?: ReactNode;
  children: ReactNode;
}

function getUserInitial(user?: AuthUser): string {
  const source = user?.displayName?.trim() || user?.email?.trim() || "U";
  return source.charAt(0).toUpperCase();
}

export function AppShell({
  primaryActionLabel = "New Task",
  onPrimaryAction,
  taskCountBadge,
  user,
  onSignOut,
  topbarLeft,
  children,
}: AppShellProps) {
  const [shellNotice, setShellNotice] = useState<string>("");
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatarUrl]);

  useEffect(() => {
    if (!shellNotice) return;
    const timer = window.setTimeout(() => setShellNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [shellNotice]);

  return (
    <div className="personal-layout">
      {/* ================= LEFT SIDEBAR ================= */}
      <aside className="pf-sidebar" aria-label="Primary Sidebar">
        <div>
          <div className="pf-brand">
            <div className="pf-brand__logo" aria-hidden="true">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <div className="pf-brand__info">
              <span className="pf-brand__name">PulseFlow</span>
              <span className="pf-brand__workspace">Personal Workspace</span>
            </div>
          </div>

          <button
            type="button"
            className="pf-new-task-btn"
            onClick={onPrimaryAction}
          >
            <span aria-hidden="true">+</span>
            <span className="pf-new-task-btn__text">{primaryActionLabel}</span>
          </button>

          <nav className="pf-nav-group" aria-label="Main Menu">
            <p className="pf-nav-label">Main Menu</p>
            <ul className="pf-nav-list">
              <li>
                <NavLink
                  to="/personal"
                  className={({ isActive }) =>
                    `pf-nav-item ${isActive ? "pf-nav-item--active" : ""}`
                  }
                >
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9 12l2 2 4-4" />
                    </svg>
                    <span className="pf-nav-item__text">My Tasks</span>
                  </span>
                  {typeof taskCountBadge === "number" && (
                    <span className="pf-nav-badge">{taskCountBadge}</span>
                  )}
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/calendar"
                  className={({ isActive }) =>
                    `pf-nav-item ${isActive ? "pf-nav-item--active" : ""}`
                  }
                >
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <span className="pf-nav-item__text">Calendar</span>
                  </span>
                </NavLink>
              </li>
              <li>
                <button
                  type="button"
                  className="pf-nav-item"
                  title="Group Mode workspace (coming soon)"
                  onClick={() =>
                    setShellNotice(
                      "Team workspaces are planned for the Group Mode sprint.",
                    )
                  }
                >
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                    <span className="pf-nav-item__text">Team</span>
                  </span>
                  <span className="pf-nav-badge">3</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="pf-nav-item"
                  title="Account summary"
                  onClick={() =>
                    setShellNotice(
                      user
                        ? `Signed in as ${user.displayName} (${user.email}).`
                        : "Signed in to Personal Workspace.",
                    )
                  }
                >
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span className="pf-nav-item__text">Profile</span>
                  </span>
                </button>
              </li>
            </ul>
          </nav>

          {onSignOut && (
            <button type="button" className="pf-nav-item" onClick={onSignOut}>
              <span className="pf-nav-item__left">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span className="pf-nav-item__text">Sign out</span>
              </span>
            </button>
          )}

          <nav className="pf-nav-group" aria-label="General">
            <p className="pf-nav-label">General</p>
            <ul className="pf-nav-list">
              <li>
                <button
                  type="button"
                  className="pf-nav-item"
                  onClick={() =>
                    setShellNotice(
                      "Workspace preferences are saved automatically per view.",
                    )
                  }
                >
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.4 1.15.17.03.34.05.51.05H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                    <span className="pf-nav-item__text">Settings</span>
                  </span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="pf-nav-item"
                  onClick={() =>
                    setShellNotice(
                      "Tip: Click any hour slot to add a block, or drag tasks onto the Calendar timeline.",
                    )
                  }
                >
                  <span className="pf-nav-item__left">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    <span className="pf-nav-item__text">Help &amp; Docs</span>
                  </span>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </aside>

      {/* ================= MAIN WORKSPACE ================= */}
      <div className="pf-main-wrapper">
        <header className="pf-topbar">
          {topbarLeft ? <div className="pf-topbar__left">{topbarLeft}</div> : null}
          <div className="pf-topbar__actions">
            <button
              type="button"
              className="pf-icon-btn"
              aria-label="Notifications"
              onClick={() =>
                setShellNotice(
                  "All caught up — time-slot reminders appear in the Calendar sidebar.",
                )
              }
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </button>
            <div
              className="pf-avatar"
              title={user ? `${user.displayName} (${user.email})` : "Personal User"}
            >
              {user?.avatarUrl && !avatarFailed ? (
                <img
                  src={user.avatarUrl}
                  alt={user.displayName}
                  className="pf-avatar__img"
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                getUserInitial(user)
              )}
              <span className="pf-avatar__status" aria-hidden="true" />
            </div>
          </div>
        </header>

        {shellNotice && (
          <div className="pf-shell-notice" role="status">
            <span>{shellNotice}</span>
            <button
              type="button"
              className="pf-shell-notice__close"
              aria-label="Dismiss notice"
              onClick={() => setShellNotice("")}
            >
              ×
            </button>
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
