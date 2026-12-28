import { useNavigate } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import type { AuthUser } from "../features/auth/types";
import { useSharedTasks } from "../features/tasks/TasksContext";
import { useReferencedGroupTasks } from "../features/tasks/hooks/useReferencedGroupTasks";
import { ReferencedGroupTaskSection } from "../features/tasks/components/ReferencedGroupTaskSection";
import type { TaskItem } from "../features/tasks/types";
import "./PersonalPage.css";
import "./MyTeamsPage.css";

export function ReferencedGroupTasksPage({
  onSignOut,
  user,
}: {
  onSignOut: () => void;
  user?: AuthUser;
}) {
  const navigate = useNavigate();
  const { stats } = useSharedTasks();

  const {
    allGroupTasks,
    filteredGroupTasks,
    groups,
    loading,
    selectedGroupId,
    setSelectedGroupId,
    searchQuery,
    setSearchQuery,
    hasActiveFilter,
    clearFilters,
    changeGroupTaskStatus,
  } = useReferencedGroupTasks();

  function handleGoToGroupTask(task: TaskItem) {
    const groupId = task.groupReference?.groupId;
    if (!groupId) return;
    navigate(
      `/team/groups/${encodeURIComponent(groupId)}/tasks?taskId=${encodeURIComponent(task.id)}`,
    );
  }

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
              Track and search referenced tasks synced across all your teams.
            </p>
          </div>
        </header>

        <ReferencedGroupTaskSection
          tasks={filteredGroupTasks}
          totalCount={allGroupTasks.length}
          groups={groups}
          loading={loading}
          selectedGroupId={selectedGroupId}
          searchQuery={searchQuery}
          hasActiveFilter={hasActiveFilter}
          onSelectGroup={setSelectedGroupId}
          onSearchChange={setSearchQuery}
          onClearFilters={clearFilters}
          onChangeStatus={(id, next) => void changeGroupTaskStatus(id, next)}
          onGoToGroupTask={handleGoToGroupTask}
        />
      </main>
    </AppShell>
  );
}