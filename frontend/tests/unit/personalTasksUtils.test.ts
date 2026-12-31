import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createPersonalTask,
  deletePersonalTask,
  evaluateTaskTiming,
  getRelativeDateString,
  getSavedViewMode,
  getTodayDateString,
  mapTask,
  patchPersonalTask,
  saveViewMode,
  toBackendStatus,
} from "../../src/features/tasks/api";
import { useTaskDeadlineClock } from "../../src/features/tasks/hooks/useTaskDeadlineClock";
import type { TaskItem } from "../../src/features/tasks/types";

function jsonResponse(status: number, payload?: unknown): Response {
  if (status === 204) return new Response(null, { status: 204 });
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("personal task utilities & API mapper (Unit)", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("[BR-TASK-07] evaluates overdue timing using UTC+7 deadline and excludes completed or undated tasks", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-30T08:00:00Z")); // 15:00+07:00

    expect(getTodayDateString()).toBe("2026-12-30");
    expect(getRelativeDateString(1)).toBe("2026-12-31");

    expect(evaluateTaskTiming("2026-12-30", "14:00", "todo")).toEqual({
      dueLabel: "2026-12-30, 14:00",
      isOverdue: true,
    });
    expect(evaluateTaskTiming("2026-12-30", "14:00", "completed")).toEqual({
      dueLabel: "2026-12-30, 14:00",
      isOverdue: false,
    });
    expect(evaluateTaskTiming("2026-12-30", null, "todo")).toEqual({
      dueLabel: "2026-12-30",
      isOverdue: false, // 23:59+07:00 still ahead of 15:00+07:00
    });
    expect(evaluateTaskTiming(null, null, "in_progress")).toEqual({
      dueLabel: "No deadline",
      isOverdue: false,
    });
  });

  it("[BR-TASK-01] converts task statuses and maps backend UTC deadlines into Asia/Ho_Chi_Minh fields", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-30T10:00:00Z")); // 17:00+07:00

    expect(toBackendStatus("todo")).toBe("TODO");
    expect(toBackendStatus("in_progress")).toBe("IN_PROGRESS");
    expect(toBackendStatus("completed")).toBe("DONE");

    const mapped = mapTask({
      id: "task-1",
      title: "Submit report",
      description: "Final draft",
      status: "IN_PROGRESS",
      importance: "IMPORTANT",
      deadline: "2026-12-30T09:30:00.000Z", // 16:30+07:00
      isOverdue: true,
      createdAt: "2026-12-29T01:00:00.000Z",
      updatedAt: "2026-12-29T02:00:00.000Z",
      subtasks: [
        { id: "11111111-1111-4111-8111-111111111111", title: "Step 1", status: "DONE" },
        { id: "22222222-2222-4222-8222-222222222222", title: "Step 2", status: "IN_PROGRESS" },
      ],
    });

    expect(mapped).toMatchObject({
      id: "task-1",
      title: "Submit report",
      description: "Final draft",
      status: "in_progress",
      importance: "important",
      dueDate: "2026-12-30",
      dueTime: "16:30",
      dueLabel: "2026-12-30, 16:30",
      isOverdue: true,
    });
    expect(mapped.subtasks).toEqual([
      { id: "11111111-1111-4111-8111-111111111111", title: "Step 1", completed: true, status: "completed" },
      { id: "22222222-2222-4222-8222-222222222222", title: "Step 2", completed: false, status: "in_progress" },
    ]);
  });

  it("[AC-010-4][AC-006-1] serializes +07:00 deadlines, strips temporary subtask IDs, and sends view preference", async () => {
    const existingUuid = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const backendTask = {
      id: "task-new",
      title: "Write tests",
      description: null,
      status: "TODO",
      importance: "IMPORTANT",
      deadline: "2026-12-31T11:30:00+07:00",
      isOverdue: false,
      createdAt: "2026-12-30T00:00:00Z",
      updatedAt: "2026-12-30T00:00:00Z",
      subtasks: [],
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(201, { status: 201, data: backendTask }))
      .mockResolvedValueOnce(jsonResponse(200, { status: 200, data: backendTask }))
      .mockResolvedValueOnce(jsonResponse(204))
      .mockResolvedValueOnce(jsonResponse(200, { status: 200, data: { user: { personalView: "TIME" } } }))
      .mockResolvedValueOnce(jsonResponse(200, { status: 200, data: { personalView: "TIME" } }));

    vi.stubGlobal("fetch", fetchMock);

    await createPersonalTask({
      title: "Write tests",
      status: "todo",
      importance: "important",
      dueDate: "2026-12-31",
      dueTime: "11:30",
      subtasks: [
        { id: "sub-temp-1", title: "Unit", completed: false },
        { id: existingUuid, title: "Integration", completed: true },
      ],
    });

    const createBody = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(createBody).toEqual({
      title: "Write tests",
      description: null,
      importance: "IMPORTANT",
      deadline: "2026-12-31T11:30:00+07:00",
      subtasks: [
        { title: "Unit", status: "TODO" },
        { id: existingUuid, title: "Integration", status: "DONE" },
      ],
    });

    await patchPersonalTask("task-new", { dueDate: null, dueTime: null, status: "DONE" });
    const patchBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    expect(patchBody).toEqual({ status: "DONE", deadline: null });

    await deletePersonalTask("task-new");
    expect(fetchMock.mock.calls[2][1]?.method).toBe("DELETE");

    expect(await getSavedViewMode()).toBe("time");
    await saveViewMode("importance");
    expect(JSON.parse(String(fetchMock.mock.calls[4][1]?.body))).toEqual({
      personalView: "IMPORTANCE",
    });
  });

  it("[AC-010-5] useTaskDeadlineClock marks tasks overdue on deadline timer and tab focus", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-30T07:29:55Z")); // 14:29:55+07:00

    let currentTasks: TaskItem[] = [
      {
        id: "t-clock",
        title: "Afternoon Deadline",
        status: "todo",
        importance: "normal",
        dueDate: "2026-12-30",
        dueTime: "14:30",
        dueLabel: "2026-12-30, 14:30",
        isOverdue: false,
        createdAt: "2026-12-30T00:00:00Z",
        updatedAt: "2026-12-30T00:00:00Z",
        subtasks: [],
      },
    ];

    const setTasks = vi.fn((updater: TaskItem[] | ((prev: TaskItem[]) => TaskItem[])) => {
      currentTasks = typeof updater === "function" ? updater(currentTasks) : updater;
    });

    const { rerender, unmount } = renderHook(
      ({ items }) => useTaskDeadlineClock(items, setTasks),
      { initialProps: { items: currentTasks } },
    );

    expect(currentTasks[0].isOverdue).toBe(false);

    // Advance 6 seconds past 14:30:00+07:00 -> scheduled timer triggers recalculation
    act(() => {
      vi.advanceTimersByTime(6_000);
    });
    expect(currentTasks[0].isOverdue).toBe(true);

    // Also recalculate immediately on window focus if clock jumped while tab slept
    currentTasks = [{ ...currentTasks[0], isOverdue: false }];
    rerender({ items: currentTasks });
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    expect(currentTasks[0].isOverdue).toBe(true);

    unmount();
  });
});

it("[BR-TASK-01] task status mapping covers all frontend statuses", () => {
  // Given
  const mappings = [
    ["todo", "TODO"],
    ["in_progress", "IN_PROGRESS"],
    ["completed", "DONE"],
  ] as const;

  // When
  const results = mappings.map(([status]) => toBackendStatus(status));

  // Then
  expect(results).toEqual(mappings.map(([, status]) => status));
});

it("[BR-TASK-07] deadline helper distinguishes overdue, completed, and missing deadlines", () => {
  // Given
  const pastDate = "2000-01-01";

  // When
  const overdue = evaluateTaskTiming(pastDate, null, "todo");
  const completed = evaluateTaskTiming(pastDate, null, "completed");
  const noDeadline = evaluateTaskTiming(null, null, "todo");

  // Then
  expect(overdue.isOverdue).toBe(true);
  expect(completed.isOverdue).toBe(false);
  expect(noDeadline.isOverdue).toBe(false);
  expect(noDeadline.dueLabel).toBe("No deadline");
});

it("[AC-027-13] date-only deadline stays non-overdue until 23:59 Vietnam time", () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date("2026-12-11T16:58:59Z"));
    expect(evaluateTaskTiming("2026-12-11", null, "todo").isOverdue).toBe(false);
    vi.setSystemTime(new Date("2026-12-11T16:59:01Z"));
    expect(evaluateTaskTiming("2026-12-11", null, "todo").isOverdue).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});

it("[AC-010-3] default importance preference maps to the Importance view", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { status: 200, data: { user: { personalView: "IMPORTANCE" } } })));
  try {
    expect(await getSavedViewMode()).toBe("importance");
  } finally {
    vi.unstubAllGlobals();
  }
});
