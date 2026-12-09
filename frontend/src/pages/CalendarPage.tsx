import { useEffect, useMemo, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import type { AuthUser } from "../features/auth/types";
import { CalendarControlsBar } from "../features/calendar/components/CalendarControlsBar";
import { MiniMonthCalendar } from "../features/calendar/components/MiniMonthCalendar";
import { TimeBlockGrid } from "../features/calendar/components/TimeBlockGrid";
import { CalendarDayTasks, CalendarTaskDetails } from "../features/calendar/components/CalendarTaskDialogs";
import type { CalendarViewMode } from "../features/calendar/types";
import { addDays, addMonths, getVietnamNowMinutes, getVietnamToday } from "../features/calendar/utils";
import { useTasks } from "../features/tasks/hooks/useTasks";
import type { TaskFormPayload, TaskItem } from "../features/tasks/types";
import { TaskFormModal } from "./PersonalPage";
import "./PersonalPage.css";
import "./CalendarPage.css";

interface CalendarPageProps {
  user?: AuthUser;
  onSignOut: () => void;
}

export function CalendarPage({ user, onSignOut }: CalendarPageProps) {
  const { tasks, status, errorMessage, reload, addTask, toggleTaskCompleted } = useTasks();
  const [viewMode, setViewMode] = useState<CalendarViewMode>("week");
  const [selectedDate, setSelectedDate] = useState(getVietnamToday);
  const [now, setNow] = useState(() => ({ date: getVietnamToday(), minutes: getVietnamNowMinutes() }));
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [taskList, setTaskList] = useState<{ date: string; hour?: number } | null>(null);

  useEffect(() => {
    const refresh = () => {
      setNow({ date: getVietnamToday(), minutes: getVietnamNowMinutes() });
    };
    const timer = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const refreshOnFocus = () => void reload();
    window.addEventListener("focus", refreshOnFocus);
    return () => window.removeEventListener("focus", refreshOnFocus);
  }, [reload]);

  const activeDates = useMemo(
    () => new Set(tasks.flatMap((task) => task.dueDate ? [task.dueDate] : [])),
    [tasks],
  );
  const selectedDayTasks = useMemo(
    () => tasks.filter((task) => task.dueDate === selectedDate),
    [tasks, selectedDate],
  );
  const completedCount = selectedDayTasks.filter((task) => task.status === "completed").length;
  const completionPercentage = selectedDayTasks.length
    ? Math.round((completedCount / selectedDayTasks.length) * 100)
    : 0;

  function navigateRange(direction: -1 | 1) {
    setSelectedDate((date) => viewMode === "month"
      ? addMonths(date, direction)
      : addDays(date, direction * (viewMode === "week" ? 7 : 1)),
    );
  }

  function saveTask(payload: TaskFormPayload) {
    void addTask(payload);
    setModalOpen(false);
  }

  return (
    <>
      <AppShell user={user} onSignOut={onSignOut} taskCountBadge={tasks.length}
        primaryActionLabel="New Task" onPrimaryAction={() => setModalOpen(true)}>
        <main className="cal-content">
          <section className="cal-header-meta" aria-labelledby="calendar-page-title">
            <div>
              <p className="cal-eyebrow"><span className="cal-eyebrow__primary">MY SCHEDULE</span></p>
              <h1 id="calendar-page-title" className="cal-page-title">Personal Calendar</h1>
              <p className="cal-page-subtitle">Your personal tasks, organized by deadline.</p>
            </div>
          </section>
          <div className="cal-workspace-split">
            <div className="cal-workspace-left">
              <CalendarControlsBar taskOnly viewMode={viewMode} onChangeViewMode={setViewMode}
                selectedDate={selectedDate} todayStr={now.date}
                onToday={() => setSelectedDate(getVietnamToday())} onNavigate={navigateRange}
                categoryFilter="all" onChangeCategoryFilter={() => {}} />
              {status === "loading" ? <p>Loading tasks...</p> : status === "error" ? (
                <div role="alert"><p>{errorMessage}</p><button type="button" onClick={() => void reload()}>Try again</button></div>
              ) : (
                <TimeBlockGrid taskOnly viewMode={viewMode} selectedDate={selectedDate}
                  todayStr={now.date} nowMinutes={now.minutes} blocks={[]} tasks={tasks}
                  onSelectDate={setSelectedDate} onChangeViewMode={setViewMode}
                  onCreateAtSlot={() => {}} onEditBlock={() => {}} onToggleBlockCompleted={() => {}}
                  onMoveBlock={() => {}} onDropTask={() => {}} onEditTask={setSelectedTask}
                  onViewAllTasks={(date, hour) => setTaskList({ date, hour })}
                  onToggleTaskCompleted={(id) => void toggleTaskCompleted(id)} />
              )}
            </div>
            <aside className="cal-workspace-right" aria-label="Calendar navigation">
              <MiniMonthCalendar selectedDate={selectedDate} todayStr={now.date}
                activeDates={activeDates} onSelectDate={setSelectedDate} />
              <section className="cal-widget-card cal-day-summary" aria-label="Selected day task summary">
                <div className="cal-widget-card__header">
                  <h2 className="cal-widget-card__title">Day at a glance</h2>
                  <span className="cal-day-summary__date">{selectedDate}</span>
                </div>
                {status === "ready" ? selectedDayTasks.length === 0 ? (
                  <div className="cal-summary-empty">
                    <span className="cal-summary-empty__icon" aria-hidden="true">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M15 10V9" /><path d="M16.472 15a6 6 0 0 1-8.943 0" /><path d="M9 10V9" /><circle cx="12" cy="12" r="10" />
                      </svg>
                    </span>
                    <div><strong>No tasks due</strong><p>Nothing scheduled for this day.</p></div>
                  </div>
                ) : <>
                    <div className="cal-day-summary__metrics">
                      <div><strong>{selectedDayTasks.length}</strong><span>Due</span></div>
                      <div><strong>{completedCount}</strong><span>Done</span></div>
                      <div><strong>{selectedDayTasks.filter((task) => task.isOverdue).length}</strong><span>Overdue</span></div>
                    </div>
                    <div className="cal-summary-progress">
                      <div className="cal-summary-progress__label"><span>Completion</span><strong>{completionPercentage}%</strong></div>
                      <div className="cal-summary-progress__track" role="progressbar" aria-label="Tasks completed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completionPercentage}>
                        <div className="cal-summary-progress__fill" style={{ width: `${completionPercentage}%` }} />
                      </div>
                    </div>
                  </> : <p className="cal-widget-note">{status === "loading" ? "Loading tasks..." : "Task data unavailable."}</p>}
              </section>
            </aside>
          </div>
        </main>
      </AppShell>
      {modalOpen && <TaskFormModal initialTask={null} onClose={() => setModalOpen(false)} onSave={saveTask} />}
      {taskList && !selectedTask && <CalendarDayTasks date={taskList.date} hour={taskList.hour}
        tasks={tasks.filter((task) => task.dueDate === taskList.date &&
          (taskList.hour === undefined || Number((task.dueTime ?? "23:59").slice(0, 2)) === taskList.hour))} onClose={() => setTaskList(null)}
        onSelectTask={setSelectedTask} />}
      {selectedTask && <CalendarTaskDetails task={selectedTask} onClose={() => setSelectedTask(null)} />}
    </>
  );
}
