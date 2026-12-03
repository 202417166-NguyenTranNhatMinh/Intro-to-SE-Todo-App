import { CalendarViewMode, TimeBlockItem } from "./types";

const VN_TZ = "Asia/Ho_Chi_Minh";

export function vietnamNowParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: VN_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

export function getVietnamToday(): string {
  return vietnamNowParts().date;
}

export function getVietnamNowMinutes(): number {
  const now = vietnamNowParts();
  return now.hour * 60 + now.minute;
}

function parseDateAnchor(dateStr: string): Date {
  return new Date(`${dateStr}T12:00:00+07:00`);
}

export function addDays(dateStr: string, offset: number): string {
  const d = parseDateAnchor(dateStr);
  d.setUTCDate(d.getUTCDate() + offset);
  return vietnamNowParts(d).date;
}

export function addMonths(dateStr: string, offset: number): string {
  const [y, m, day] = dateStr.split("-").map(Number);
  const targetMonthIndex = (m - 1) + offset;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const daysInTargetMonth = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0),
  ).getUTCDate();
  const clampedDay = Math.min(day, daysInTargetMonth);
  return `${targetYear}-${String(normalizedMonth + 1).padStart(2, "0")}-${String(
    clampedDay,
  ).padStart(2, "0")}`;
}

export function getWeekStartMonday(dateStr: string): string {
  const d = parseDateAnchor(dateStr);
  const utcDay = d.getUTCDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = utcDay === 0 ? -6 : 1 - utcDay;
  return addDays(dateStr, diffToMonday);
}

const WEEKDAY_SHORT = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

export interface WeekDayColumn {
  date: string;
  dayShort: string;
  dayNumber: number;
  isWeekend: boolean;
}

export function getWeekdayShort(dateStr: string): string {
  const d = parseDateAnchor(dateStr);
  return WEEKDAY_SHORT[d.getUTCDay()];
}

export function getWeekDays(anchorDate: string): WeekDayColumn[] {
  const monday = getWeekStartMonday(anchorDate);
  return Array.from({ length: 7 }, (_, idx) => {
    const date = addDays(monday, idx);
    const d = parseDateAnchor(date);
    const weekday = d.getUTCDay();
    return {
      date,
      dayShort: WEEKDAY_SHORT[weekday],
      dayNumber: Number(date.slice(8, 10)),
      isWeekend: weekday === 0 || weekday === 6,
    };
  });
}

export interface MonthCell {
  date: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

export function getMonthCalendarCells(
  year: number,
  monthIndex0: number,
): MonthCell[] {
  const firstDay = new Date(Date.UTC(year, monthIndex0, 1, 5, 0, 0));
  const startWeekday = firstDay.getUTCDay(); // 0=Sun
  const startDateStr = `${year}-${String(monthIndex0 + 1).padStart(2, "0")}-01`;
  const gridStart = addDays(startDateStr, -startWeekday);

  return Array.from({ length: 42 }, (_, idx) => {
    const date = addDays(gridStart, idx);
    const cellMonth0 = Number(date.slice(5, 7)) - 1;
    return {
      date,
      dayNumber: Number(date.slice(8, 10)),
      inCurrentMonth: cellMonth0 === monthIndex0,
    };
  });
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function minutesToHHmm(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(":").map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : 0;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatMinutes12h(totalMinutes: number): string {
  return formatTime12h(minutesToHHmm(totalMinutes));
}

export function formatTimeShort(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(":").map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : 0;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const suffix = h >= 12 ? "p" : "a";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0
    ? `${h12}${suffix}`
    : `${h12}:${String(m).padStart(2, "0")}${suffix}`;
}

export function formatTimeRangeCompact(start: string, end: string): string {
  const s = formatTimeShort(start);
  const e = formatTimeShort(end);
  if (s.slice(-1) === e.slice(-1)) {
    return `${s.slice(0, -1)}–${e}`;
  }
  return `${s}–${e}`;
}

export function getBlockDurationMinutes(block: Pick<TimeBlockItem, "startTime" | "endTime">): number {
  return Math.max(15, parseTimeToMinutes(block.endTime) - parseTimeToMinutes(block.startTime));
}

export function formatDurationCompact(minutes: number): string {
  const hrs = minutes / 60;
  if (minutes < 60) return `${minutes}m`;
  if (minutes % 60 === 0) return `${hrs.toFixed(1)}h`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export function formatHoursDecimal(minutes: number): string {
  return `${(minutes / 60).toFixed(1)}h`;
}

export function formatShortDate(dateStr: string): string {
  return parseDateAnchor(dateStr).toLocaleDateString("en-US", {
    timeZone: VN_TZ,
    month: "short",
    day: "numeric",
  });
}

export function formatLongDate(dateStr: string): string {
  return parseDateAnchor(dateStr).toLocaleDateString("en-US", {
    timeZone: VN_TZ,
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatMonthYearTitle(year: number, monthIndex0: number): string {
  const d = new Date(Date.UTC(year, monthIndex0, 15, 5, 0, 0));
  return d.toLocaleDateString("en-US", {
    timeZone: VN_TZ,
    month: "long",
    year: "numeric",
  });
}

export function formatRangeHeading(
  viewMode: CalendarViewMode,
  anchorDate: string,
  todayStr: string,
): string {
  if (viewMode === "day") {
    const prefix = anchorDate === todayStr ? "Today • " : "";
    return `${prefix}${formatLongDate(anchorDate)}`;
  }

  if (viewMode === "month") {
    const year = Number(anchorDate.slice(0, 4));
    const month0 = Number(anchorDate.slice(5, 7)) - 1;
    return formatMonthYearTitle(year, month0);
  }

  const days = getWeekDays(anchorDate);
  const start = days[0].date;
  const end = days[6].date;
  const currentWeekStart = getWeekStartMonday(todayStr);
  const prefix = start === currentWeekStart ? "This Week " : "";
  const year = end.slice(0, 4);
  return `${prefix}(${formatShortDate(start)} – ${formatShortDate(end)}, ${year})`;
}

export interface PositionedTimeBlock {
  block: TimeBlockItem;
  startMinutes: number;
  endMinutes: number;
  columnIndex: number;
  columnCount: number;
}

export function layoutDayTimeBlocks(blocks: TimeBlockItem[]): PositionedTimeBlock[] {
  const sorted = [...blocks]
    .map((block) => {
      const startMinutes = parseTimeToMinutes(block.startTime);
      const endMinutes = Math.max(startMinutes + 30, parseTimeToMinutes(block.endTime));
      return { block, startMinutes, endMinutes };
    })
    .sort((a, b) => a.startMinutes - b.startMinutes || b.endMinutes - a.endMinutes);

  const clusters: { items: typeof sorted; maxEnd: number }[] = [];
  for (const item of sorted) {
    const lastCluster = clusters[clusters.length - 1];
    if (!lastCluster || item.startMinutes >= lastCluster.maxEnd) {
      clusters.push({ items: [item], maxEnd: item.endMinutes });
    } else {
      lastCluster.items.push(item);
      lastCluster.maxEnd = Math.max(lastCluster.maxEnd, item.endMinutes);
    }
  }

  const result: PositionedTimeBlock[] = [];
  for (const cluster of clusters) {
    const colEnds: number[] = [];
    const assigned = cluster.items.map((item) => {
      let col = colEnds.findIndex((end) => end <= item.startMinutes);
      if (col === -1) {
        col = colEnds.length;
        colEnds.push(item.endMinutes);
      } else {
        colEnds[col] = item.endMinutes;
      }
      return { ...item, columnIndex: col };
    });

    const columnCount = Math.max(1, colEnds.length);
    for (const entry of assigned) {
      result.push({
        ...entry,
        columnCount,
      });
    }
  }

  return result;
}

export function findOverlappingBlock(
  date: string,
  startTime: string,
  endTime: string,
  existing: TimeBlockItem[],
  ignoreId?: string,
): TimeBlockItem | null {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  return (
    existing.find((item) => {
      if (item.id === ignoreId || item.date !== date) return false;
      const itemStart = parseTimeToMinutes(item.startTime);
      const itemEnd = parseTimeToMinutes(item.endTime);
      return start < itemEnd && end > itemStart;
    }) ?? null
  );
}

export function findNextFreeSlot(
  date: string,
  existing: TimeBlockItem[],
  durationMinutes = 60,
): string {
  for (let startMin = 8 * 60; startMin <= 20 * 60; startMin += 30) {
    const startTime = minutesToHHmm(startMin);
    const endTime = minutesToHHmm(startMin + durationMinutes);
    if (!findOverlappingBlock(date, startTime, endTime, existing)) {
      return startTime;
    }
  }
  return "09:00";
}
