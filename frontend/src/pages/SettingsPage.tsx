import { useProtectedAuth } from "../app/ProtectedRoute";
import { AppShell } from "../components/layout/AppShell";
import { CheckIcon } from "../components/icons/PersonalPageIcons";
import { WorkspaceLogoIcon, TasksNavigationIcon, CalendarNavigationIcon, TeamNavigationIcon, GroupTasksNavigationIcon, ProfileNavigationIcon, SettingsIcon } from "../components/icons/AppShellIcons";
import { PersonalOverview } from "../features/tasks/components/PersonalOverview";
import { useSharedTasks } from "../features/tasks/TasksContext";
import type { Theme } from "../features/settings/theme";
import "./SettingsPage.css";

function Preview({ mode }: { mode: Theme }) {
  const { viewMode } = useSharedTasks();
  return <div className="theme-preview" data-theme={mode} aria-hidden="true" inert>
    <div className="theme-canvas">
      <div className="theme-sidebar">
        <div className="pf-brand"><WorkspaceLogoIcon />PulseFlow</div>
        <div className="pf-new-task-btn">＋ New Task</div>
        <p className="pf-nav-label">Main Menu</p>
        <div className="pf-nav-item pf-nav-item--active"><TasksNavigationIcon />My Tasks</div>
        <div className="pf-nav-item"><CalendarNavigationIcon />Calendar</div>
        <div className="pf-nav-item"><TeamNavigationIcon />Team</div>
        <div className="pf-nav-item"><GroupTasksNavigationIcon />Group Tasks</div>
        <div className="pf-nav-item"><ProfileNavigationIcon />Profile</div>
        <p className="pf-nav-label">General</p>
        <div className="pf-nav-item"><SettingsIcon />Settings</div>
      </div>
      <div className="pf-content">
        <PersonalOverview viewControl={<span className="theme-view">View: {viewMode === "time" ? "Time" : "Importance"} ⌄</span>} />
        <div className="pf-quick-add-row"><div className="pf-quick-add">＋ Quick add a personal task for today...</div><span className="pf-btn-primary">Add Task</span></div>
      </div>
    </div>
  </div>;
}

export function SettingsPage() {
  const { user, onSignOut, appearance } = useProtectedAuth();
  const { stats } = useSharedTasks();
  return <AppShell user={user} onSignOut={onSignOut} taskCountBadge={stats.total} showPrimaryAction={false}>
    <main className="pf-content my-teams-content">
      <header className="my-teams-header"><div>
        <span className="pf-ref-page-eyebrow">PREFERENCES</span>
        <h1>Settings</h1><p>Choose how PulseFlow looks for you.</p>
      </div></header>
      <section className="appearance-panel">
        <h2>Appearance</h2>
        <fieldset><legend>Theme</legend>
          <div className="theme-options">
            {(["light", "dark"] as const).map(mode => (
              <label className="theme-choice" key={mode}>
                <input type="radio" name="theme" checked={appearance.theme === mode}
                  onChange={() => appearance.chooseTheme(mode)} />
                <Preview mode={mode} />
                <span className="theme-caption">
                  <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
                    {mode === "light" ? <><circle cx="12" cy="12" r="5" /><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" /></> : <path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z" />}
                  </svg>
                  {mode === "light" ? "Light" : "Dark"}
                  <span className="theme-check">{appearance.theme === mode && <CheckIcon />}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {appearance.storageError && <p role="alert">Could not save this theme in your browser.</p>}
      </section>
    </main>
  </AppShell>;
}
