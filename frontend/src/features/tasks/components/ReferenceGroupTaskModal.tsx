import { useMemo } from "react";
import { GroupSummary } from "../hooks/useReferencedGroupTasks";
import { TaskItem } from "../types";

export interface ReferenceGroupTaskModalProps {
  groups: GroupSummary[];
  tasks: TaskItem[];
  hiddenGroupSet: Set<string>;
  hiddenTaskSet: Set<string>;
  onToggleHideGroup: (groupId: string) => void;
  onToggleHideTask: (taskId: string) => void;
  onUnhideAll: () => void;
  onClose: () => void;
}

export function ReferenceGroupTaskModal({
  groups,
  tasks,
  hiddenGroupSet,
  hiddenTaskSet,
  onToggleHideGroup,
  onToggleHideTask,
  onUnhideAll,
  onClose,
}: ReferenceGroupTaskModalProps) {
  const totalHiddenCount = hiddenGroupSet.size + hiddenTaskSet.size;

  const groupedTasks = useMemo(() => {
    return groups.map((grp) => ({
      ...grp,
      items: tasks.filter(
        (t) => (t.groupReference?.groupId ?? "group-default") === grp.groupId,
      ),
    }));
  }, [groups, tasks]);

  return (
    <div
      className="pf-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ref-group-modal-title"
      onClick={onClose}
    >
      <div
        className="pf-modal"
        style={{ maxWidth: 480 }}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="pf-modal__header">
          <h2 id="ref-group-modal-title" className="pf-modal__title">
            Manage Board Visibility
          </h2>
          <button
            type="button"
            className="pf-modal__close"
            aria-label="Đóng hộp thoại"
            onClick={onClose}
          >
            ✕
          </button>
        </header>

        <div
          className="pf-modal__body"
          style={{
            maxHeight: "65vh",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          {groupedTasks.length === 0 ? (
            <div className="pf-ref-empty">No groups or tasks available.</div>
          ) : (
            groupedTasks.map((grp) => {
              const isGroupVisible = !hiddenGroupSet.has(grp.groupId);

              return (
                <div
                  key={grp.groupId}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: "10px 14px",
                    backgroundColor: "#ffffff",
                  }}
                >
                  {/* Dòng Nhóm (Cha) */}
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      cursor: "pointer",
                      fontWeight: 700,
                      fontSize: 14.5,
                      color: isGroupVisible ? "#0f172a" : "#94a3b8",
                    }}
                  >
                    <span>{grp.groupName}</span>
                    <input
                      type="checkbox"
                      checked={isGroupVisible}
                      onChange={() => onToggleHideGroup(grp.groupId)}
                      style={{
                        width: 17,
                        height: 17,
                        accentColor: "#6d28d9",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    />
                  </label>

                  {/* Danh sách Task con thụt vào trong */}
                  {grp.items.length > 0 && (
                    <div
                      style={{
                        marginTop: 8,
                        paddingLeft: 18,
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                        borderLeft: "2px solid #f1f5f9",
                      }}
                    >
                      {grp.items.map((task) => {
                        const isTaskVisible =
                          isGroupVisible && !hiddenTaskSet.has(task.id);

                        return (
                          <label
                            key={task.id}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 12,
                              cursor: isGroupVisible
                                ? "pointer"
                                : "not-allowed",
                              fontSize: 13.5,
                              color: isTaskVisible ? "#334155" : "#94a3b8",
                              textDecoration: isTaskVisible
                                ? "none"
                                : "line-through",
                            }}
                          >
                            <span
                              style={{
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                              title={task.title}
                            >
                              {task.title}
                            </span>
                            <input
                              type="checkbox"
                              checked={isTaskVisible}
                              disabled={!isGroupVisible}
                              onChange={() => onToggleHideTask(task.id)}
                              style={{
                                width: 16,
                                height: 16,
                                accentColor: "#6d28d9",
                                cursor: isGroupVisible
                                  ? "pointer"
                                  : "not-allowed",
                                flexShrink: 0,
                              }}
                            />
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <footer
          className="pf-modal__footer"
          style={{ justifyContent: "space-between" }}
        >
          <div>
            {totalHiddenCount > 0 && (
              <button
                type="button"
                className="pf-btn-secondary"
                onClick={onUnhideAll}
              >
                Show All
              </button>
            )}
          </div>
          <button type="button" className="pf-btn-primary" onClick={onClose}>
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}