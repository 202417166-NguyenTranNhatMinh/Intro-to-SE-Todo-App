import { describe, expect, it } from "vitest";
import type { TimeBlockItem } from "../../src/features/calendar/types";
import {
  addDays,
  addMonths,
  findNextFreeSlot,
  findOverlappingBlock,
  formatDurationCompact,
  formatHoursDecimal,
  formatLongDate,
  formatRangeHeading,
  formatTime12h,
  formatTimeRangeCompact,
  formatTimeShort,
  getBlockDurationMinutes,
  getMonthCalendarCells,
  getWeekDays,
  getWeekStartMonday,
  layoutDayTimeBlocks,
  minutesToHHmm,
  parseTimeToMinutes,
} from "../../src/features/calendar/utils";

function makeBlock(overrides: Partial<TimeBlockItem> & Pick<TimeBlockItem, "id" | "startTime" | "endTime">): TimeBlockItem {
  return {
    title: "Focus Block",
    date: "2026-12-30",
    category: "deep_work",
    priority: "normal",
    completed: false,
    isProtected: true,
    dndAuto: false,
    source: "pulseflow",
    createdAt: "2026-12-30T00:00:00Z",
    updatedAt: "2026-12-30T00:00:00Z",
    ...overrides,
  };
}

describe("calendar date, formatting & time-block layout utilities (Unit)", () => {
  it("[TECH] shifts days and months safely including leap-year/month-end clamping", () => {
    expect(addDays("2026-12-30", 2)).toBe("2027-01-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonths("2026-03-31", -1)).toBe("2026-02-28");
  });

  it("[TECH] computes Monday-anchored 7-day weeks and 42-cell month grids", () => {
    // 2026-12-30 is Wednesday; week is Mon Dec 28 -> Sun Jan 3
    expect(getWeekStartMonday("2026-12-30")).toBe("2026-12-28");
    // Sunday maps back 6 days to Monday Dec 28
    expect(getWeekStartMonday("2027-01-03")).toBe("2026-12-28");

    const weekDays = getWeekDays("2026-12-30");
    expect(weekDays).toHaveLength(7);
    expect(weekDays[0]).toMatchObject({ date: "2026-12-28", dayShort: "MON", dayNumber: 28, isWeekend: false });
    expect(weekDays[5]).toMatchObject({ date: "2027-01-02", dayShort: "SAT", dayNumber: 2, isWeekend: true });
    expect(weekDays[6]).toMatchObject({ date: "2027-01-03", dayShort: "SUN", dayNumber: 3, isWeekend: true });

    const cells = getMonthCalendarCells(2026, 11); // December 2026
    expect(cells).toHaveLength(42);
    expect(cells.filter((cell) => cell.inCurrentMonth)).toHaveLength(31);
    expect(cells[0].date).toBe("2026-11-29");
  });

  it("[TECH] formats 12-hour times, compact ranges, durations, and range headings", () => {
    expect(parseTimeToMinutes("09:45")).toBe(585);
    expect(parseTimeToMinutes("invalid")).toBe(0);
    expect(minutesToHHmm(585)).toBe("09:45");
    expect(minutesToHHmm(9999)).toBe("23:59");

    expect(formatTime12h("00:05")).toBe("12:05 AM");
    expect(formatTime12h("13:30")).toBe("01:30 PM");
    expect(formatTimeShort("09:00")).toBe("9a");
    expect(formatTimeShort("14:15")).toBe("2:15p");
    expect(formatTimeRangeCompact("09:00", "11:00")).toBe("9–11a");
    expect(formatTimeRangeCompact("11:00", "13:00")).toBe("11a–1p");

    const shortBlock = makeBlock({ id: "b1", startTime: "09:00", endTime: "09:05" });
    expect(getBlockDurationMinutes(shortBlock)).toBe(15);
    expect(formatDurationCompact(45)).toBe("45m");
    expect(formatDurationCompact(120)).toBe("2.0h");
    expect(formatDurationCompact(90)).toBe("1h 30m");
    expect(formatHoursDecimal(150)).toBe("2.5h");
    expect(formatLongDate("2026-12-30")).toBe("Wednesday, Dec 30, 2026");

    expect(formatRangeHeading("day", "2026-12-30", "2026-12-30")).toMatch(/^Today • /);
    expect(formatRangeHeading("month", "2026-12-30", "2026-12-30")).toBe("December 2026");
    expect(formatRangeHeading("week", "2026-12-30", "2026-12-30")).toMatch(/^This Week \(/);
  });

  it("[TECH] assigns side-by-side columns for overlapping blocks and finds free slots", () => {
    const blocks: TimeBlockItem[] = [
      makeBlock({ id: "a", startTime: "08:00", endTime: "09:30" }),
      makeBlock({ id: "b", startTime: "09:00", endTime: "10:00" }),
      makeBlock({ id: "c", startTime: "11:00", endTime: "12:00" }),
    ];

    const positioned = layoutDayTimeBlocks(blocks);
    const byId = new Map(positioned.map((item) => [item.block.id, item]));
    expect(byId.get("a")).toMatchObject({ columnIndex: 0, columnCount: 2 });
    expect(byId.get("b")).toMatchObject({ columnIndex: 1, columnCount: 2 });
    expect(byId.get("c")).toMatchObject({ columnIndex: 0, columnCount: 1 });

    expect(findOverlappingBlock("2026-12-30", "08:30", "09:15", blocks)?.id).toBe("a");
    expect(findOverlappingBlock("2026-12-30", "08:30", "09:15", blocks, "a")?.id).toBe("b");
    expect(findOverlappingBlock("2026-12-30", "10:00", "11:00", blocks)).toBeNull();
    expect(findNextFreeSlot("2026-12-30", blocks, 60)).toBe("10:00");
  });
});
