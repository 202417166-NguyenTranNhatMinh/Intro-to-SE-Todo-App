import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useReferencedGroupTasks } from "../features/tasks/hooks/useReferencedGroupTasks";
import { ReferencedGroupTaskSection } from "../features/tasks/components/ReferencedGroupTaskSection";
import { ReferenceGroupTaskModal } from "../features/tasks/components/ReferenceGroupTaskModal";
import { TaskDetailModal } from "../features/tasks/components/TaskDetailModal";
import { TaskItem } from "../features/tasks/types";
import "./PersonalPage.css";

export interface GroupListPageProps {
  onSignOut?: () => void;
}

export function GroupListPage({ onSignOut }: GroupListPageProps) {
  const navigate = useNavigate();

  const {
    allGroupTasks,
    visibleGroupTasks,
    groups,
    hiddenGroupSet,
    hiddenTaskSet,
    hiddenCount,
    toggleHideGroup,
    toggleHideTask,
    unhideAll,
    changeGroupTaskStatus,
    toggleGroupSubtask,
  } = useReferencedGroupTasks();

  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);

  const filteredTasks = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return visibleGroupTasks.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        (t.description ?? "").toLowerCase().includes(q) ||
        (t.groupReference?.groupName ?? "").toLowerCase().includes(q)
      );
    });
  }, [visibleGroupTasks, keyword, statusFilter]);

  const detailTask = useMemo(() => {
    if (!detailTaskId) return null;
    return allGroupTasks.find((t) => t.id === detailTaskId) ?? null;
  }, [detailTaskId, allGroupTasks]);

  function handleGoToGroupTask(task: TaskItem) {
    const groupId = task.groupReference?.groupId ?? "group-default";
    const originalTaskId = task.groupReference?.originalTaskId ?? task.id;
    navigate(`/groups/${groupId}?taskId=${encodeURIComponent(originalTaskId)}`);
  }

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
              <span className="pf-brand__workspace">Team & Group Tasks</span>
            </div>
          </div>

          <nav className="pf-nav-group" aria-label="Main Menu">
            <p className="pf-nav-label">Main Menu</p>
            <ul className="pf-nav-list">
              <li>
                <button
                  type="button"
                  className="pf-nav-item"
                  onClick={() => navigate("/personal")}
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
                </button>
              </li>
              <li>
                <button type="button" className="pf-nav-item">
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
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="pf-nav-item pf-nav-item--active"
                  aria-current="page"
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
                  <span className="pf-nav-badge">
                    {visibleGroupTasks.length}
                  </span>
                </button>
              </li>
              <li>
                <button type="button" className="pf-nav-item">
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
              Sign out
            </button>
          )}
        </div>
      </aside>

      {/* ================= MAIN WORKSPACE ================= */}
      <div className="pf-main-wrapper">
        <header className="pf-topbar">
          <div className="pf-topbar__actions">
            <button
              type="button"
              className="pf-icon-btn"
              aria-label="Notifications"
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
            <div className="pf-avatar" title="Team Member">
              U
            </div>
          </div>
        </header>

        <main className="pf-content">
          <section className="pf-hero" aria-labelledby="team-page-title">
            <div>
              <h1 id="team-page-title" className="pf-hero__title">
                Team & Group Tasks
              </h1>
              <p className="pf-hero__subtitle">
                {visibleGroupTasks.length} visible tasks across {groups.length}{" "}
                groups · {hiddenCount} hidden.
              </p>
            </div>
          </section>

          <div className="pf-toolbar">
            <div className="pf-filter-bar" role="search">
              <input
                type="search"
                className="pf-search-input"
                placeholder="Search group tasks or group name..."
                aria-label="Search group tasks"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
              <select
                className="pf-select-pill"
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">Status: All</option>
                <option value="todo">Todo</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Done</option>
              </select>
            </div>
          </div>

          <ReferencedGroupTaskSection
            tasks={filteredTasks}
            hiddenCount={hiddenCount}
            onOpenManageModal={() => setIsManageModalOpen(true)}
            onViewDetail={(task) => setDetailTaskId(task.id)}
            onChangeStatus={changeGroupTaskStatus}
            onGoToGroupTask={handleGoToGroupTask}
          />
        </main>
      </div>

      {/* Modal quản lý Hide / Unhide Group & Task */}
      {isManageModalOpen && (
        <ReferenceGroupTaskModal
          groups={groups}
          tasks={allGroupTasks}
          hiddenGroupSet={hiddenGroupSet}
          hiddenTaskSet={hiddenTaskSet}
          onToggleHideGroup={toggleHideGroup}
          onToggleHideTask={toggleHideTask}
          onUnhideAll={unhideAll}
          onClose={() => setIsManageModalOpen(false)}
        />
      )}

      {/* Modal Group Task Detail */}
      {detailTask && (
        <TaskDetailModal
          task={detailTask}
          onClose={() => setDetailTaskId(null)}
          onToggleStatus={(id, next) => changeGroupTaskStatus(id, next)}
          onToggleSubtask={(id, subId) => toggleGroupSubtask(id, subId)}
        />
      )}
    </div>
  );
}