import { WorkspaceLogoIcon, TasksNavigationIcon, CalendarNavigationIcon, TeamNavigationIcon, GroupTasksNavigationIcon, ProfileNavigationIcon, SignOutIcon, SettingsIcon, HelpIcon, NotificationIcon } from "../icons/AppShellIcons";
import { ReactNode, useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import type { AuthUser } from "../../features/auth/types";
import { fetchInvitationCount } from "../../features/groups/api";
import "./AppShell.css";

interface AppShellProps {
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  showPrimaryAction?: boolean;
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
  showPrimaryAction = true,
  taskCountBadge,
  user,
  onSignOut,
  topbarLeft,
  children,
}: AppShellProps) {
  const location = useLocation();
  const [shellNotice, setShellNotice] = useState<string>("");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState<number | null>(null);
  const [notificationError, setNotificationError] = useState("");
  const notificationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notificationsOpen) return;
    const controller = new AbortController();
    setNotificationCount(null);
    setNotificationError("");
    void fetchInvitationCount(controller.signal)
      .then(({ count }) => {
        if (!controller.signal.aborted) setNotificationCount(count);
      })
      .catch(() => {
        if (!controller.signal.aborted) setNotificationError("Could not load invitations. Please try again.");
      });
    return () => controller.abort();
  }, [notificationsOpen, user?.id]);

  useEffect(() => {
    if (!notificationsOpen) return;
    function closeOnOutsideClick(event: PointerEvent) {
      if (!notificationRef.current?.contains(event.target as Node)) setNotificationsOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setNotificationsOpen(false);
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [notificationsOpen]);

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
              <WorkspaceLogoIcon />
            </div>
            <div className="pf-brand__info">
              <span className="pf-brand__name">PulseFlow</span>
              <span className="pf-brand__workspace">Personal Workspace</span>
            </div>
          </div>

          {showPrimaryAction && (
            <button
              type="button"
              className="pf-new-task-btn"
              onClick={onPrimaryAction}
            >
              <span aria-hidden="true">+</span>
              <span className="pf-new-task-btn__text">{primaryActionLabel}</span>
            </button>
          )}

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
                    <TasksNavigationIcon />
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
                    <CalendarNavigationIcon />
                    <span className="pf-nav-item__text">Calendar</span>
                  </span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/team/tasks"
                  className={`pf-nav-item ${location.pathname.startsWith("/team") ? "pf-nav-item--active" : ""}`}
                >
                  <span className="pf-nav-item__left">
                    <TeamNavigationIcon />
                    <span className="pf-nav-item__text">Team</span>
                  </span>
                  <span className="pf-nav-badge">3</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/group-tasks"
                  className={({ isActive }) =>
                    `pf-nav-item ${isActive ? "pf-nav-item--active" : ""}`
                  }
                >
                  <span className="pf-nav-item__left">
                    <GroupTasksNavigationIcon />
                    <span className="pf-nav-item__text">Group Tasks</span>
                  </span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `pf-nav-item ${isActive ? "pf-nav-item--active" : ""}`
                  }
                >
                  <span className="pf-nav-item__left">
                    <ProfileNavigationIcon />
                    <span className="pf-nav-item__text">Profile</span>
                  </span>
                </NavLink>
              </li>
            </ul>
          </nav>

          {onSignOut && (
            <button type="button" className="pf-nav-item" onClick={onSignOut}>
              <span className="pf-nav-item__left">
                <SignOutIcon />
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
                    <SettingsIcon />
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
                    <HelpIcon />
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
            <div className="pf-notifications" ref={notificationRef}>
              <button
                type="button"
                className="pf-icon-btn"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                aria-controls="pf-notifications-panel"
                onClick={() => setNotificationsOpen((open) => !open)}
              >
                <NotificationIcon />
              </button>
              {notificationsOpen && (
                <section id="pf-notifications-panel" className="pf-notifications__panel" aria-label="Notifications">
                  <h2>Notifications</h2>
                  {notificationError ? (
                    <p role="alert">{notificationError}</p>
                  ) : notificationCount === null ? (
                    <p role="status">Loading invitations...</p>
                  ) : notificationCount === 0 ? (
                    <p>You have no pending invitations.</p>
                  ) : (
                    <p>You have <strong>{notificationCount} pending {notificationCount === 1 ? "invitation" : "invitations"}</strong> to join a team. Check your email to respond.</p>
                  )}
                </section>
              )}
            </div>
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