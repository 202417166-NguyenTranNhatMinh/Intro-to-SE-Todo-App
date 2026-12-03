import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import type { AuthUser } from "../features/auth/types";
import { CalendarControlsBar } from "../features/calendar/components/CalendarControlsBar";
import { CalendarStatsRibbon } from "../features/calendar/components/CalendarStatsRibbon";
import { ConnectedCalendarsCard } from "../features/calendar/components/ConnectedCalendarsCard";
import { FocusShieldCard } from "../features/calendar/components/FocusShieldCard";
import { MiniMonthCalendar } from "../features/calendar/components/MiniMonthCalendar";
import { TimeBlockGrid } from "../features/calendar/components/TimeBlockGrid";
import { TimeBlockModal } from "../features/calendar/components/TimeBlockModal";
import { TimeSlotRemindersCard } from "../features/calendar/components/TimeSlotRemindersCard";
import { UnscheduledTasksCard } from "../features/calendar/components/UnscheduledTasksCard";
import { useCalendar } from "../features/calendar/hooks/useCalendar";
import { TimeBlockFormPayload, TimeBlockItem } from "../features/calendar/types";
import { findNextFreeSlot, minutesToHHmm } from "../features/calendar/utils";
import type { TaskItem } from "../features/tasks/types";
import "./PersonalPage.css";
import "./CalendarPage.css";

interface CalendarPageProps {
  user?: AuthUser;
  onSignOut: () => void;
}

export function CalendarPage({ user, onSignOut }: CalendarPageProps) {
  const {
    viewMode,
    setViewMode,
    selectedDate,
    setSelectedDate,
    todayStr,
    nowMinutes,
    navigateRange,
    goToday,
    blocks,
    allBlocks,
    categoryFilter,
    setCategoryFilter,
    settings,
    updateSettings,
    reminders,
    toggleReminder,
    addReminder,
    removeReminder,
    stats,
    tasks,
    openTasks,
    scheduledTaskIds,
    tasksStatus,
    tasksError,
    reloadTasks,
    toggleTaskCompleted,
    createBlock,
    updateBlock,
    deleteBlock,
    moveBlock,
    scheduleTaskIntoSlot,
  } = useCalendar(user);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<TimeBlockItem | null>(null);
  const [prefillSlot, setPrefillSlot] = useState<{
    date: string;
    startTime: string;
    endTime: string;
    linkedTask?: TaskItem | null;
  } | null>(null);
  const [syncNotice, setSyncNotice] = useState<string>("");
  const syncTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, []);

  const modalTasks = useMemo(() => {
    if (!editingBlock?.linkedTaskId) return openTasks;
    const alreadyPresent = openTasks.some(
      (t) => t.id === editingBlock.linkedTaskId,
    );
    if (alreadyPresent) return openTasks;
    const linked = tasks.find((t) => t.id === editingBlock.linkedTaskId);
    return linked ? [linked, ...openTasks] : openTasks;
  }, [editingBlock?.linkedTaskId, openTasks, tasks]);

  const activeDates = useMemo(() => {
    const set = new Set<string>();
    for (const block of blocks) set.add(block.date);
    for (const task of tasks) {
      if (task.dueDate) set.add(task.dueDate);
    }
    return set;
  }, [blocks, tasks]);

  function openNewBlockModal(
    date = selectedDate,
    startTime = "09:00",
    linkedTask: TaskItem | null = null,
  ) {
    const [sh, sm] = startTime.split(":").map(Number);
    const endTime = minutesToHHmm(Math.min(23 * 60 + 59, sh * 60 + sm + 60));
    setEditingBlock(null);
    setPrefillSlot({ date, startTime, endTime, linkedTask });
    setIsModalOpen(true);
  }

  function openEditModal(block: TimeBlockItem) {
    setEditingBlock(block);
    setPrefillSlot(null);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingBlock(null);
    setPrefillSlot(null);
  }

  function showNotice(message: string) {
    setSyncNotice(message);
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      setSyncNotice("");
      syncTimerRef.current = null;
    }, 3000);
  }

  async function handleSaveBlock(
    payload: TimeBlockFormPayload,
    editingId?: string,
  ) {
    if (editingId) {
      await updateBlock(editingId, payload);
    } else {
      await createBlock(payload);
    }
    setSelectedDate(payload.date);
    closeModal();
    if (categoryFilter !== "all" && categoryFilter !== payload.category) {
      showNotice(
        `Saved "${payload.title}" (hidden by active category filter).`,
      );
    }
  }

  async function handleDeleteBlock(blockId: string) {
    await deleteBlock(blockId);
    closeModal();
  }

  function handleSyncCalendars() {
    void reloadTasks();
    showNotice("Synced personal tasks & calendar sources.");
  }

  function handleDropTask(taskId: string, date: string, startTime: string) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    void scheduleTaskIntoSlot(task, date, startTime, 60);
  }

  function handleQuickScheduleTask(task: TaskItem) {
    const fallbackDate = selectedDate >= todayStr ? selectedDate : todayStr;
    const targetDate =
      task.dueDate && task.dueDate >= todayStr ? task.dueDate : fallbackDate;
    const freeStart = findNextFreeSlot(targetDate, allBlocks, 60);
    openNewBlockModal(targetDate, freeStart, task);
  }

  function handleToggleBlockCompleted(block: TimeBlockItem) {
    void updateBlock(block.id, { completed: !block.completed });
  }

  return (
    <>
      <AppShell
        primaryActionLabel="New Time Block"
        onPrimaryAction={() => openNewBlockModal(selectedDate, "09:00")}
        taskCountBadge={tasks.length}
        user={user}
        onSignOut={onSignOut}
      >
        <main className="cal-content">
          {/* Top Header & Meta Section */}
          <section
            className="cal-header-meta"
            aria-labelledby="calendar-page-title"
          >
            <div>
              <p className="cal-eyebrow">
                <span className="cal-eyebrow__primary">MY SCHEDULE</span>
                <span>•</span>
                <span>PERSONAL FOCUS</span>
              </p>
              <h1 id="calendar-page-title" className="cal-page-title">
                Personal Calendar &amp; Time Blocks
              </h1>
              <p className="cal-page-subtitle">
                Manage personal schedule, protected deep work sessions, habits,
                and integrated calendar accounts.
              </p>
            </div>

            <div className="cal-header-actions">
              <button
                type="button"
                className="cal-sync-btn"
                onClick={handleSyncCalendars}
              >
                <span className="cal-sync-dot" aria-hidden="true" />
                <span>Sync Calendars</span>
              </button>
              <button
                type="button"
                className="cal-add-event-btn"
                onClick={() => openNewBlockModal(selectedDate, "09:00")}
              >
                <span aria-hidden="true">+</span>
                <span>Add Event / Focus Block</span>
              </button>
            </div>
          </section>

          {syncNotice && (
            <div className="cal-toast" role="status">
              {syncNotice}
            </div>
          )}

          {/* Quick Stats Metric Ribbon */}
          <CalendarStatsRibbon stats={stats} />

          {/* Main Workspace Split: 70% Left, 30% Right */}
          <div className="cal-workspace-split">
            <div className="cal-workspace-left">
              <CalendarControlsBar
                viewMode={viewMode}
                onChangeViewMode={setViewMode}
                selectedDate={selectedDate}
                todayStr={todayStr}
                onToday={goToday}
                onNavigate={navigateRange}
                categoryFilter={categoryFilter}
                onChangeCategoryFilter={setCategoryFilter}
              />

              <TimeBlockGrid
                viewMode={viewMode}
                selectedDate={selectedDate}
                todayStr={todayStr}
                nowMinutes={nowMinutes}
                blocks={blocks}
                tasks={tasks}
                onSelectDate={setSelectedDate}
                onChangeViewMode={setViewMode}
                onCreateAtSlot={(dateStr, timeStr) =>
                  openNewBlockModal(dateStr, timeStr)
                }
                onEditBlock={openEditModal}
                onToggleBlockCompleted={handleToggleBlockCompleted}
                onMoveBlock={(blockId, nextDate, nextStart) =>
                  void moveBlock(blockId, nextDate, nextStart)
                }
                onDropTask={handleDropTask}
                onToggleTaskCompleted={(id) => void toggleTaskCompleted(id)}
              />
            </div>

            <aside
              className="cal-workspace-right"
              aria-label="Calendar Widgets"
            >
              <MiniMonthCalendar
                selectedDate={selectedDate}
                todayStr={todayStr}
                activeDates={activeDates}
                onSelectDate={setSelectedDate}
              />

              <FocusShieldCard
                stats={stats}
                settings={settings}
                onUpdateSettings={(partial) => void updateSettings(partial)}
              />

              <UnscheduledTasksCard
                tasks={openTasks}
                scheduledTaskIds={scheduledTaskIds}
                status={tasksStatus}
                errorMessage={tasksError}
                onRetry={() => void reloadTasks()}
                onQuickSchedule={handleQuickScheduleTask}
                onToggleTaskCompleted={(id) => void toggleTaskCompleted(id)}
              />

              <ConnectedCalendarsCard
                settings={settings}
                onUpdateSettings={(partial) => void updateSettings(partial)}
              />

              <TimeSlotRemindersCard
                reminders={reminders}
                onToggleReminder={(id) => void toggleReminder(id)}
                onAddReminder={(title) => void addReminder(title)}
                onRemoveReminder={(id) => void removeReminder(id)}
              />
            </aside>
          </div>
        </main>
      </AppShell>

      {isModalOpen && (
        <TimeBlockModal
          initialBlock={editingBlock}
          prefill={prefillSlot}
          tasks={modalTasks}
          existingBlocks={allBlocks}
          autoDeclineDeepWork={settings.autoDeclineDeepWork}
          onClose={closeModal}
          onSave={handleSaveBlock}
          onDelete={handleDeleteBlock}
        />
      )}
    </>
  );
}
