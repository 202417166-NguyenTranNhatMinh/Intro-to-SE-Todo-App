import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AuthUser } from "../../auth/types";
import { useSharedTasks } from "../../tasks/TasksContext";
import type { TaskItem } from "../../tasks/types";
import {
  createTimeBlockRecord,
  deleteTimeBlockRecord,
  fetchCalendarData,
  saveFocusShieldSettings,
  saveTimeSlotReminders,
  updateTimeBlockRecord,
} from "../api";
import {
  CalendarStats,
  CalendarViewMode,
  FocusShieldSettings,
  TimeBlockCategory,
  TimeBlockFormPayload,
  TimeBlockItem,
  TimeSlotReminder,
} from "../types";
import {
  addDays,
  addMonths,
  formatDurationCompact,
  formatHoursDecimal,
  getBlockDurationMinutes,
  getVietnamNowMinutes,
  getVietnamToday,
} from "../utils";

export function useCalendar(user?: AuthUser) {
  const {
    tasks,
    status: tasksStatus,
    errorMessage: tasksError,
    reload: reloadTasks,
    toggleTaskCompleted,
  } = useSharedTasks();

  const [viewMode, setViewMode] = useState<CalendarViewMode>("week");
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getVietnamToday(),
  );
  const [todayStr, setTodayStr] = useState<string>(() => getVietnamToday());
  const [nowMinutes, setNowMinutes] = useState<number>(() =>
    getVietnamNowMinutes(),
  );

  const [blocks, setBlocks] = useState<TimeBlockItem[]>([]);
  const [settings, setSettings] = useState<FocusShieldSettings>({
    dailyTargetMinutes: 240,
    autoDeclineDeepWork: true,
    slackStatusSync: true,
    connectedGoogle: true,
    connectedIcloud: true,
    googleEmail: user?.email || "personal@pulseflow.app",
  });
  const [reminders, setReminders] = useState<TimeSlotReminder[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<
    TimeBlockCategory | "all"
  >("all");
  const [isLoaded, setIsLoaded] = useState(false);

  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const remindersRef = useRef(reminders);
  remindersRef.current = reminders;

  useEffect(() => {
    let active = true;
    void fetchCalendarData(user?.id, user?.email).then((data) => {
      if (!active) return;
      setBlocks(data.blocks);
      setSettings(data.settings);
      setReminders(data.reminders);
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [user?.id, user?.email]);

  useEffect(() => {
    const refreshClock = () => {
      setTodayStr(getVietnamToday());
      setNowMinutes(getVietnamNowMinutes());
    };
    const interval = window.setInterval(refreshClock, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const visibleBlocks = useMemo(() => {
    return blocks.filter((block) => {
      if (block.source === "google" && !settings.connectedGoogle) return false;
      if (block.source === "icloud" && !settings.connectedIcloud) return false;
      if (categoryFilter !== "all" && block.category !== categoryFilter)
        return false;
      return true;
    });
  }, [blocks, settings.connectedGoogle, settings.connectedIcloud, categoryFilter]);

  const navigateRange = useCallback(
    (direction: -1 | 1) => {
      setSelectedDate((current) => {
        if (viewMode === "day") return addDays(current, direction);
        if (viewMode === "month") return addMonths(current, direction);
        return addDays(current, direction * 7);
      });
    },
    [viewMode],
  );

  const goToday = useCallback(() => {
    setSelectedDate(getVietnamToday());
  }, []);

  const createBlock = useCallback(
    async (payload: TimeBlockFormPayload) => {
      const created = await createTimeBlockRecord(
        user?.id,
        user?.email,
        payload,
      );
      setBlocks((prev) => [...prev, created]);
      return created;
    },
    [user?.id, user?.email],
  );

  const updateBlock = useCallback(
    async (
      blockId: string,
      updates: Partial<TimeBlockFormPayload> & { completed?: boolean },
    ) => {
      const updated = await updateTimeBlockRecord(
        user?.id,
        user?.email,
        blockId,
        updates,
      );
      setBlocks((prev) =>
        prev.map((item) => (item.id === blockId ? updated : item)),
      );
      return updated;
    },
    [user?.id, user?.email],
  );

  const deleteBlock = useCallback(
    async (blockId: string) => {
      await deleteTimeBlockRecord(user?.id, user?.email, blockId);
      setBlocks((prev) => prev.filter((item) => item.id !== blockId));
    },
    [user?.id, user?.email],
  );

  const moveBlock = useCallback(
    async (blockId: string, nextDate: string, nextStartTime: string) => {
      const target = blocksRef.current.find((b) => b.id === blockId);
      if (!target) return;
      const duration = getBlockDurationMinutes(target);
      const [sh, sm] = nextStartTime.split(":").map(Number);
      const nextStartMin = sh * 60 + sm;
      const maxStart = Math.max(0, 23 * 60 + 45 - duration);
      const clampedStart = Math.max(0, Math.min(maxStart, nextStartMin));
      const clampedEnd = Math.min(23 * 60 + 59, clampedStart + duration);
      const startH = String(Math.floor(clampedStart / 60)).padStart(2, "0");
      const startM = String(clampedStart % 60).padStart(2, "0");
      const endH = String(Math.floor(clampedEnd / 60)).padStart(2, "0");
      const endM = String(clampedEnd % 60).padStart(2, "0");

      await updateBlock(blockId, {
        date: nextDate,
        startTime: `${startH}:${startM}`,
        endTime: `${endH}:${endM}`,
      });
    },
    [updateBlock],
  );

  const scheduleTaskIntoSlot = useCallback(
    async (task: TaskItem, date: string, startTime: string, durationMin = 60) => {
      const safeDuration = Math.max(15, durationMin);
      const [sh, sm] = startTime.split(":").map(Number);
      const rawStartMin = sh * 60 + sm;
      const maxStart = Math.max(0, 23 * 60 + 45 - safeDuration);
      const clampedStart = Math.max(0, Math.min(maxStart, rawStartMin));
      const clampedEnd = Math.min(23 * 60 + 59, clampedStart + safeDuration);
      const startH = String(Math.floor(clampedStart / 60)).padStart(2, "0");
      const startM = String(clampedStart % 60).padStart(2, "0");
      const endH = String(Math.floor(clampedEnd / 60)).padStart(2, "0");
      const endM = String(clampedEnd % 60).padStart(2, "0");

      return createBlock({
        title: task.title,
        description: task.description,
        date,
        startTime: `${startH}:${startM}`,
        endTime: `${endH}:${endM}`,
        category: task.importance === "important" ? "deep_work" : "task",
        priority: task.importance === "important" ? "high" : "normal",
        isProtected: task.importance === "important",
        dndAuto: task.importance === "important",
        locationOrTag: "Personal Task",
        linkedTaskId: task.id,
        source: "pulseflow",
      });
    },
    [createBlock],
  );

  const updateSettings = useCallback(
    async (partial: Partial<FocusShieldSettings>) => {
      const next = { ...settingsRef.current, ...partial };
      settingsRef.current = next;
      setSettings(next);
      await saveFocusShieldSettings(user?.id, user?.email, next);
    },
    [user?.id, user?.email],
  );

  const toggleReminder = useCallback(
    async (reminderId: string) => {
      const next = remindersRef.current.map((item) =>
        item.id === reminderId ? { ...item, completed: !item.completed } : item,
      );
      remindersRef.current = next;
      setReminders(next);
      await saveTimeSlotReminders(user?.id, user?.email, next);
    },
    [user?.id, user?.email],
  );

  const addReminder = useCallback(
    async (title: string, metaLabel = "Scheduled reminder") => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const uid =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
      const next: TimeSlotReminder[] = [
        ...remindersRef.current,
        {
          id: `rem-${uid}`,
          title: trimmed,
          metaLabel,
          completed: false,
        },
      ];
      remindersRef.current = next;
      setReminders(next);
      await saveTimeSlotReminders(user?.id, user?.email, next);
    },
    [user?.id, user?.email],
  );

  const removeReminder = useCallback(
    async (reminderId: string) => {
      const next = remindersRef.current.filter(
        (item) => item.id !== reminderId,
      );
      remindersRef.current = next;
      setReminders(next);
      await saveTimeSlotReminders(user?.id, user?.email, next);
    },
    [user?.id, user?.email],
  );

  const stats: CalendarStats = useMemo(() => {
    const dayBlocks = visibleBlocks.filter((b) => b.date === selectedDate);
    const deepWorkMinutes = dayBlocks
      .filter((b) => b.category === "deep_work" || b.category === "task")
      .reduce((acc, b) => acc + getBlockDurationMinutes(b), 0);

    const meetingBlocks = dayBlocks.filter((b) => b.category === "meeting");
    const meetingMinutes = meetingBlocks.reduce(
      (acc, b) => acc + getBlockDurationMinutes(b),
      0,
    );

    const bufferMinutes = dayBlocks
      .filter((b) => b.category === "wellness" || b.category === "habit")
      .reduce((acc, b) => acc + getBlockDurationMinutes(b), 0);

    const target = Math.max(60, settings.dailyTargetMinutes);
    const percent = Math.min(100, Math.round((deepWorkMinutes / target) * 100));
    const deltaMinutes = deepWorkMinutes - target;
    const deltaPrefix = deltaMinutes >= 0 ? "+" : "-";
    const deltaHours =
      deltaMinutes === 0
        ? "On target"
        : `${deltaPrefix}${formatDurationCompact(Math.abs(deltaMinutes))} vs target`;

    return {
      deepWorkMinutesToday: deepWorkMinutes,
      deepWorkHoursLabel: formatHoursDecimal(deepWorkMinutes),
      deepWorkDeltaLabel: deltaHours,
      meetingMinutesToday: meetingMinutes,
      meetingHoursLabel: formatHoursDecimal(meetingMinutes),
      meetingCountToday: meetingBlocks.length,
      bufferMinutesToday: bufferMinutes,
      bufferHoursLabel: formatHoursDecimal(bufferMinutes),
      focusTargetPercent: percent,
      focusProgressText: `${formatDurationCompact(deepWorkMinutes)} / ${formatDurationCompact(target)}`,
    };
  }, [visibleBlocks, selectedDate, settings.dailyTargetMinutes]);

  const scheduledTaskIds = useMemo(() => {
    const set = new Set<string>();
    for (const block of blocks) {
      if (block.linkedTaskId) set.add(block.linkedTaskId);
    }
    return set;
  }, [blocks]);

  const openTasks = useMemo(
    () => tasks.filter((task) => task.status !== "completed"),
    [tasks],
  );

  return {
    isLoaded,
    viewMode,
    setViewMode,
    selectedDate,
    setSelectedDate,
    todayStr,
    nowMinutes,
    navigateRange,
    goToday,
    blocks: visibleBlocks,
    allBlocks: blocks,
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
  };
}
