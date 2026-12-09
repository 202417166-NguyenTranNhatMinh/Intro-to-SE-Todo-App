import {
  FocusShieldSettings,
  TimeBlockFormPayload,
  TimeBlockItem,
  TimeSlotReminder,
} from "./types";
import { addDays, getVietnamToday, getWeekStartMonday } from "./utils";

interface PersistedCalendarState {
  blocks: TimeBlockItem[];
  settings: FocusShieldSettings;
  reminders: TimeSlotReminder[];
}

function getStorageKey(userId?: string): string {
  return `pulseflow_calendar_v1_${userId || "local"}`;
}

function createInitialSeed(userEmail?: string): PersistedCalendarState {
  const today = getVietnamToday();
  const monday = getWeekStartMonday(today);
  const nowIso = new Date().toISOString();

  // Anchor sample blocks around today and this week so the schedule canvas
  // demonstrates Personal Habits, Protected Deep Work, Wellness, and Meetings immediately.
  const tomorrow = addDays(today, 1);
  const dayAfter = monday === today ? addDays(today, 2) : monday;

  const blocks: TimeBlockItem[] = [
    {
      id: "tb-seed-habit-1",
      title: "Morning Mindfulness & Daily Priority Planning",
      description: "Review overdue items and lock today's top 3 priorities.",
      date: today,
      startTime: "08:30",
      endTime: "09:30",
      category: "habit",
      priority: "normal",
      isProtected: false,
      dndAuto: false,
      locationOrTag: "Personal Sanctuary",
      completed: false,
      source: "pulseflow",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tb-seed-deep-1",
      title: "Deep Work: Core Design System Specs v2.0",
      description:
        "Finalize layout tokens, framing depth rules, and interactive states.",
      date: today,
      startTime: "10:00",
      endTime: "12:00",
      category: "deep_work",
      priority: "high",
      isProtected: true,
      dndAuto: true,
      locationOrTag: "PulseFlow / Web UI",
      completed: false,
      source: "pulseflow",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tb-seed-wellness-1",
      title: "Lunch & Screen-free Break",
      description: "Step away from screens and recharge energy.",
      date: today,
      startTime: "12:30",
      endTime: "13:30",
      category: "wellness",
      priority: "normal",
      isProtected: false,
      dndAuto: false,
      locationOrTag: "Recharge",
      completed: false,
      source: "pulseflow",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tb-seed-meeting-1",
      title: "1-on-1 Sync with Product Lead",
      description: "Align sprint milestones and review calendar module progress.",
      date: today,
      startTime: "14:00",
      endTime: "15:00",
      category: "meeting",
      priority: "normal",
      isProtected: false,
      dndAuto: false,
      participantsText: "With Marcus Vance",
      meetingUrl: "https://meet.google.com",
      completed: false,
      source: "google",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tb-seed-deep-2",
      title: "Deep Work: Code Review & PR Checks",
      description: "Async PR reviews and TypeScript build verification.",
      date: today,
      startTime: "15:30",
      endTime: "17:00",
      category: "deep_work",
      priority: "normal",
      isProtected: true,
      dndAuto: true,
      locationOrTag: "Engineering",
      completed: false,
      source: "pulseflow",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tb-seed-tomorrow-1",
      title: "Deep Work: API Integration & Edge Cases",
      description: "Connect calendar time-blocking flows with task endpoints.",
      date: tomorrow,
      startTime: "09:30",
      endTime: "11:30",
      category: "deep_work",
      priority: "high",
      isProtected: true,
      dndAuto: true,
      locationOrTag: "PulseFlow / Frontend",
      completed: false,
      source: "pulseflow",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tb-seed-other-1",
      title: "Weekly Reflection & Planning",
      description: "Organize backlog and adjust focus targets.",
      date: dayAfter,
      startTime: "16:00",
      endTime: "17:00",
      category: "habit",
      priority: "normal",
      isProtected: false,
      dndAuto: false,
      locationOrTag: "Personal Review",
      completed: false,
      source: "icloud",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const settings: FocusShieldSettings = {
    dailyTargetMinutes: 240,
    autoDeclineDeepWork: true,
    slackStatusSync: true,
    connectedGoogle: true,
    connectedIcloud: true,
    googleEmail: userEmail || "personal@pulseflow.app",
  };

  const reminders: TimeSlotReminder[] = [
    {
      id: "rem-1",
      title: "Prepare notes for Marcus 1-on-1",
      metaLabel: "Due 01:50 PM • Completed",
      completed: true,
      linkedBlockId: "tb-seed-meeting-1",
    },
    {
      id: "rem-2",
      title: "Ship UI spec feedback to team",
      metaLabel: "Tied to 03:30 PM Focus Block",
      isHighlightMeta: true,
      completed: false,
      linkedBlockId: "tb-seed-deep-2",
    },
    {
      id: "rem-3",
      title: "Hydration & Stretches (15m)",
      metaLabel: "05:15 PM Buffer",
      completed: false,
    },
  ];

  return { blocks, settings, reminders };
}

function readState(userId?: string, userEmail?: string): PersistedCalendarState {
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) {
      const seed = createInitialSeed(userEmail);
      window.localStorage.setItem(getStorageKey(userId), JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedCalendarState>;
    const fallback = createInitialSeed(userEmail);
    return {
      blocks: Array.isArray(parsed.blocks) ? parsed.blocks : fallback.blocks,
      settings: parsed.settings
        ? { ...fallback.settings, ...parsed.settings }
        : fallback.settings,
      reminders: Array.isArray(parsed.reminders)
        ? parsed.reminders
        : fallback.reminders,
    };
  } catch {
    return createInitialSeed(userEmail);
  }
}

function writeState(userId: string | undefined, state: PersistedCalendarState) {
  try {
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export async function fetchCalendarData(userId?: string, userEmail?: string) {
  return readState(userId, userEmail);
}

export async function createTimeBlockRecord(
  userId: string | undefined,
  userEmail: string | undefined,
  payload: TimeBlockFormPayload,
): Promise<TimeBlockItem> {
  const state = readState(userId, userEmail);
  const now = new Date().toISOString();
  const created: TimeBlockItem = {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `tb-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    title: payload.title.trim(),
    description: payload.description?.trim() || undefined,
    date: payload.date,
    startTime: payload.startTime,
    endTime: payload.endTime,
    category: payload.category,
    priority: payload.priority,
    isProtected: payload.isProtected,
    dndAuto: payload.dndAuto,
    locationOrTag: payload.locationOrTag?.trim() || undefined,
    participantsText: payload.participantsText?.trim() || undefined,
    meetingUrl: payload.meetingUrl?.trim() || undefined,
    linkedTaskId: payload.linkedTaskId ?? null,
    completed: false,
    source: payload.source,
    createdAt: now,
    updatedAt: now,
  };
  writeState(userId, { ...state, blocks: [...state.blocks, created] });
  return created;
}

export async function updateTimeBlockRecord(
  userId: string | undefined,
  userEmail: string | undefined,
  blockId: string,
  updates: Partial<TimeBlockFormPayload> & { completed?: boolean },
): Promise<TimeBlockItem> {
  const state = readState(userId, userEmail);
  const now = new Date().toISOString();
  let updatedItem: TimeBlockItem | null = null;
  const nextBlocks = state.blocks.map((item) => {
    if (item.id !== blockId) return item;
    updatedItem = {
      ...item,
      ...updates,
      title: updates.title !== undefined ? updates.title.trim() : item.title,
      description:
        updates.description !== undefined
          ? updates.description.trim() || undefined
          : item.description,
      locationOrTag:
        updates.locationOrTag !== undefined
          ? updates.locationOrTag.trim() || undefined
          : item.locationOrTag,
      participantsText:
        updates.participantsText !== undefined
          ? updates.participantsText.trim() || undefined
          : item.participantsText,
      meetingUrl:
        updates.meetingUrl !== undefined
          ? updates.meetingUrl.trim() || undefined
          : item.meetingUrl,
      updatedAt: now,
    };
    return updatedItem;
  });

  if (!updatedItem) throw new Error("Time block not found.");
  writeState(userId, { ...state, blocks: nextBlocks });
  return updatedItem;
}

export async function deleteTimeBlockRecord(
  userId: string | undefined,
  userEmail: string | undefined,
  blockId: string,
): Promise<void> {
  const state = readState(userId, userEmail);
  writeState(userId, {
    ...state,
    blocks: state.blocks.filter((item) => item.id !== blockId),
  });
}

export async function saveFocusShieldSettings(
  userId: string | undefined,
  userEmail: string | undefined,
  settings: FocusShieldSettings,
): Promise<FocusShieldSettings> {
  const state = readState(userId, userEmail);
  writeState(userId, { ...state, settings });
  return settings;
}

export async function saveTimeSlotReminders(
  userId: string | undefined,
  userEmail: string | undefined,
  reminders: TimeSlotReminder[],
): Promise<TimeSlotReminder[]> {
  const state = readState(userId, userEmail);
  writeState(userId, { ...state, reminders });
  return reminders;
}
