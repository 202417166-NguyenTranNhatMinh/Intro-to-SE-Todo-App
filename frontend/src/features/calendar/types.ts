export type CalendarViewMode = "day" | "week" | "month" | "schedule";

export type TimeBlockCategory =
  | "deep_work"
  | "meeting"
  | "habit"
  | "wellness"
  | "task";

export type TimeBlockSource = "pulseflow" | "google" | "icloud";

export type TimeBlockPriority = "normal" | "high";

export interface TimeBlockItem {
  id: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD (Asia/Ho_Chi_Minh)
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  category: TimeBlockCategory;
  priority: TimeBlockPriority;
  isProtected: boolean;
  dndAuto: boolean;
  locationOrTag?: string;
  participantsText?: string;
  meetingUrl?: string;
  linkedTaskId?: string | null;
  completed: boolean;
  source: TimeBlockSource;
  createdAt: string;
  updatedAt: string;
}

export interface TimeBlockFormPayload {
  title: string;
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  category: TimeBlockCategory;
  priority: TimeBlockPriority;
  isProtected: boolean;
  dndAuto: boolean;
  locationOrTag?: string;
  participantsText?: string;
  meetingUrl?: string;
  linkedTaskId?: string | null;
  source: TimeBlockSource;
}

export interface FocusShieldSettings {
  dailyTargetMinutes: number;
  autoDeclineDeepWork: boolean;
  slackStatusSync: boolean;
  connectedGoogle: boolean;
  connectedIcloud: boolean;
  googleEmail: string;
}

export interface TimeSlotReminder {
  id: string;
  title: string;
  metaLabel: string;
  isHighlightMeta?: boolean;
  completed: boolean;
  linkedBlockId?: string;
}

export interface CalendarStats {
  deepWorkMinutesToday: number;
  deepWorkHoursLabel: string;
  deepWorkDeltaLabel: string;
  meetingMinutesToday: number;
  meetingHoursLabel: string;
  meetingCountToday: number;
  bufferMinutesToday: number;
  bufferHoursLabel: string;
  focusTargetPercent: number;
  focusProgressText: string;
}
