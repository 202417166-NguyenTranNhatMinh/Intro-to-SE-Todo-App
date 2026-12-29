import { useEffect, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import type { AuthUser } from "../features/auth/types";
import { useSharedTasks } from "../features/tasks/TasksContext";
import { useReferencedGroupTasks } from "../features/tasks/hooks/useReferencedGroupTasks";
import { ReferencedGroupTaskSection } from "../features/tasks/components/ReferencedGroupTaskSection";
import "./PersonalPage.css";
import "./MyTeamsPage.css";

export function ReferencedGroupTasksPage({
  onSignOut,
  user,
}: {
  onSignOut: () => void;
  user?: AuthUser;
}) {
  const { stats } = useSharedTasks();

  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [range, setRange] = useState({ start: "", end: "" });
  const [page, setPage] = useState(1);
  const { tasks, total, loading, initialLoading, error } = useReferencedGroupTasks(range.start, range.end, page);
  const pages = Math.max(1, Math.ceil(total / 20));
  useEffect(() => {
    if (!loading && !error && page > pages) setPage(pages);
  }, [loading, error, page, pages]);

  return (
    <AppShell
      showPrimaryAction={false}
      taskCountBadge={stats.total}
      user={user}
      onSignOut={onSignOut}
    >
      <main className="pf-content my-teams-content">
        <header className="my-teams-header pf-ref-page-header">
          <div>
            <span className="pf-ref-page-eyebrow">TEAM WORKSPACE</span>
            <h1>Group Tasks</h1>
            <p>
              Tasks assigned to you across your teams, ordered by deadline.
            </p>
          </div>
        </header>

        {error && <p role="alert">{error}</p>}
        <ReferencedGroupTaskSection
          tasks={tasks} totalCount={total} initialLoading={initialLoading} busy={loading}
          filters={<form className="assigned-date-filter" onSubmit={event => {
            event.preventDefault(); setRange({ start, end }); setPage(1);
          }}>
            <label>Start date<input type="date" value={start} max={end || undefined} onChange={event => setStart(event.target.value)} /></label>
            <label>End date<input type="date" value={end} min={start || undefined} onChange={event => setEnd(event.target.value)} /></label>
            <button className="pf-btn-primary" type="submit">Search</button>
          </form>}
        />
        <nav className="group-task-pagination" aria-label="Assigned task pages">
          <button disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {pages} · {total} tasks</span>
          <button disabled={loading || page >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      </main>
    </AppShell>
  );
}