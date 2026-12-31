import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProtectedRoute, useProtectedAuth } from "../../src/app/ProtectedRoute";
import { TimeBlockGrid } from "../../src/features/calendar/components/TimeBlockGrid";
import { TimeBlockModal } from "../../src/features/calendar/components/TimeBlockModal";
import { UnscheduledTasksCard } from "../../src/features/calendar/components/UnscheduledTasksCard";
import type { TimeBlockItem } from "../../src/features/calendar/types";
import { addDays, getVietnamToday } from "../../src/features/calendar/utils";
import type { TaskItem } from "../../src/features/tasks/types";
import { CalendarPage } from "../../src/pages/CalendarPage";

function CalendarRoute() {
  const { user, onSignOut } = useProtectedAuth();
  return <CalendarPage user={user} onSignOut={onSignOut} />;
}

function json(status: number, data: unknown, message = "Success"): Response {
  return new Response(JSON.stringify({ status, message, data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("CalendarPage & Calendar components (Integration)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("[AC-012-2][AC-012-3][AC-012-3-G][AC-012-5][AC-012-6] integrates CalendarPage, CalendarControlsBar, TimeBlockGrid, MiniMonthCalendar, and CalendarTaskDialogs", async () => {
    const user = userEvent.setup();
    const today = getVietnamToday();

    let personalTasks: {
      id: string;
      title: string;
      description: string | null;
      status: "TODO" | "IN_PROGRESS" | "DONE";
      importance: "NORMAL" | "IMPORTANT";
      deadline: string | null;
      isOverdue: boolean;
      createdAt: string;
      updatedAt: string;
      subtasks: { id: string; title: string; status: "TODO" | "IN_PROGRESS" | "DONE" }[];
    }[] = [
      {
        id: "p-today",
        title: "Personal Today Review",
        description: "Check notes",
        status: "TODO",
        importance: "IMPORTANT",
        deadline: `${today}T10:30:00+07:00`,
        isOverdue: false,
        createdAt: "2026-12-29T00:00:00Z",
        updatedAt: "2026-12-29T00:00:00Z",
        subtasks: [
          { id: "sub-p1", title: "Verify slides", status: "DONE" },
        ],
      },
    ];

    let groupTasks: {
      id: string;
      groupId: string;
      groupName: string;
      title: string;
      description: string | null;
      status: "TODO" | "IN_PROGRESS" | "DONE";
      deadline: string | null;
      isOverdue: boolean;
      createdAt: string;
      updatedAt: string;
      assignee: { id: string; displayName: string; username: string | null } | null;
      subtasks: { id: string; title: string; status: "TODO" | "IN_PROGRESS" | "DONE" }[];
    }[] = [
      {
        id: "g-today",
        groupId: "grp-1",
        groupName: "SE Group 8",
        title: "Team QA Sync",
        description: "Group task",
        status: "TODO",
        deadline: `${today}T14:00:00+07:00`,
        isOverdue: false,
        createdAt: "2026-12-29T00:00:00Z",
        updatedAt: "2026-12-29T00:00:00Z",
        assignee: { id: "u1", displayName: "Hang Le", username: "hangle" },
        subtasks: [{ id: "sub-g1", title: "Run e2e", status: "TODO" }],
      },
    ];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();
        const method = init?.method ?? "GET";

        if (url === "/api/auth/me") {
          return json(200, {
            user: {
              id: "u1",
              email: "hang@example.com",
              displayName: "Hang Le",
              avatarUrl: null,
              username: "hangle",
              personalView: "IMPORTANCE",
            },
          });
        }
        if (url === "/api/tasks" && method === "GET") return json(200, personalTasks);
        if (url === "/api/tasks" && method === "POST") {
          const body = JSON.parse(String(init?.body));
          const created = {
            id: "p-created",
            title: body.title,
            description: body.description ?? null,
            status: "TODO" as const,
            importance: body.importance ?? "NORMAL",
            deadline: body.deadline ?? `${today}T23:59:00+07:00`,
            isOverdue: false,
            createdAt: "2026-12-30T00:00:00Z",
            updatedAt: "2026-12-30T00:00:00Z",
            subtasks: [],
          };
          personalTasks = [created, ...personalTasks];
          return json(201, created, "Created");
        }
        if (url.startsWith("/api/users/me/group-tasks")) {
          return json(200, {
            items: groupTasks,
            pagination: { page: 1, limit: 20, total: groupTasks.length },
          });
        }
        if (url === `/api/groups/grp-1/tasks/g-today/status` && method === "PATCH") {
          groupTasks = groupTasks.map((t) =>
            t.id === "g-today" ? { ...t, status: "DONE" as const } : t,
          );
          return json(200, groupTasks[0]);
        }
        if (url === `/api/tasks/p-today` && method === "PATCH") {
          personalTasks = personalTasks.map((t) =>
            t.id === "p-today" ? { ...t, status: "DONE" as const } : t,
          );
          return json(200, personalTasks[0]);
        }
        return json(404, null);
      }),
    );

    render(
      <MemoryRouter initialEntries={["/calendar"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/calendar" element={<CalendarRoute />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: "Personal Calendar" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Personal Today Review/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Team QA Sync/ })).toBeInTheDocument();

    // [AC-012-6] Selected day summary
    // Day at a glance shows 2 tasks due today
    const glance = screen.getByLabelText("Selected day task summary");
    expect(within(glance).getByText("Due").closest("div")).toHaveTextContent("2Due");
    expect(within(glance).getByText("Done").closest("div")).toHaveTextContent("0Done");

    // [AC-012-5] Calendar view switch
    // Switch Month -> Day tabs
    await user.click(screen.getByRole("tab", { name: "Month" }));
    expect(screen.getByLabelText("Monthly calendar view")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Day" }));
    // [AC-012-3] Read-only personal details
    // Click personal task on Day timeline -> opens Task details modal
    await user.click(screen.getByRole("button", { name: /Personal Today Review/ }));
    const detailsDialog = await screen.findByRole("dialog", { name: "Task details" });
    expect(within(detailsDialog).getByText("To make changes, open My Tasks.")).toBeInTheDocument();
    expect(within(detailsDialog).getByText("Verify slides")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Task details" })).not.toBeInTheDocument();

    // [AC-012-3-G] Group task details and team link
    // Click group task -> shows Open in team link
    await user.click(screen.getByRole("button", { name: /Team QA Sync/ }));
    const groupDetails = await screen.findByRole("dialog", { name: "Task details" });
    expect(within(groupDetails).getByRole("link", { name: /Open in team/i })).toHaveAttribute(
      "href",
      "/team/groups/grp-1/tasks",
    );
    await user.click(within(groupDetails).getByRole("button", { name: "Close" }));

    // [AC-012-2] Task creation and calendar refresh
    // Add task via sidebar New Task CTA: Cancel does nothing, then Create saves
    await user.click(screen.getByRole("button", { name: "New Task" }));
    const cancelledDialog = screen.getByRole("dialog", { name: "Add New Task" });
    await user.type(within(cancelledDialog).getByLabelText(/Task Title/i), "Discarded Calendar Draft");
    await user.click(within(cancelledDialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText(/Discarded Calendar Draft/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "New Task" }));
    const createDialog = screen.getByRole("dialog", { name: "Add New Task" });
    await user.type(within(createDialog).getByLabelText(/Task Title/i), "Calendar Created Task");
    await user.click(within(createDialog).getByRole("button", { name: "Create Task" }));
    expect(await screen.findByRole("button", { name: /Calendar Created Task/ })).toBeInTheDocument();

    // [AC-012-5] Calendar navigation
    // Navigate Next period / Previous period / Today via CalendarControlsBar
    const initialHeading = document.querySelector(".cal-range-title")!.textContent;
    await user.click(screen.getByRole("button", { name: "Next period" }));
    expect(document.querySelector(".cal-range-title")!.textContent).not.toBe(initialHeading);
    await user.click(screen.getByRole("button", { name: "Previous period" }));
    expect(document.querySelector(".cal-range-title")!.textContent).toBe(initialHeading);
    await user.click(screen.getByRole("button", { name: "Next period" }));
    await user.click(screen.getByRole("button", { name: "Today" }));
    expect(document.querySelector(".cal-range-title")!.textContent).toBe(initialHeading);

    // [AC-012-6] Empty selected day
    // Pick another day on MiniMonthCalendar that has 0 tasks -> Day at a glance empty state
    const otherDay = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".cal-mini-day:not(.cal-mini-day--muted)"),
    ).find((btn) => btn.textContent?.trim() !== String(Number(today.slice(8, 10))));
    expect(otherDay).toBeTruthy();
    await user.click(otherDay!);
    expect(screen.getByText("No tasks due")).toBeInTheDocument();
  });

  it("[AC-012-1][AC-012-4][AC-012-5] excludes undated tasks, opens CalendarDayTasks (View all), handles overdue pill & load retry", async () => {
    const user = userEvent.setup();
    const today = getVietnamToday();
    let attempt = 0;

    const crowdedTasks = [
      {
        id: "p-undated",
        title: "No Deadline Personal Task",
        description: null,
        status: "TODO" as const,
        importance: "NORMAL" as const,
        deadline: null,
        isOverdue: false,
        createdAt: "2026-12-29T00:00:00Z",
        updatedAt: "2026-12-29T00:00:00Z",
        subtasks: [],
      },
      ...[1, 2, 3, 4].map((idx) => ({
        id: `p-slot-${idx}`,
        title: `Overflow Slot Task ${idx}`,
        description: null,
        status: "TODO" as const,
        importance: "NORMAL" as const,
        deadline: `${today}T23:${10 + idx}:00+07:00`,
        isOverdue: idx === 1,
        createdAt: "2026-12-29T00:00:00Z",
        updatedAt: "2026-12-29T00:00:00Z",
        subtasks: [],
      })),
    ];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url === "/api/auth/me") {
          return json(200, {
            user: {
              id: "u1",
              email: "hang@example.com",
              displayName: "Hang Le",
              avatarUrl: null,
              username: "hangle",
              personalView: "IMPORTANCE",
            },
          });
        }
        if (url === "/api/tasks") {
          attempt++;
          if (attempt === 1) return json(500, null, "Calendar load error");
          return json(200, crowdedTasks);
        }
        if (url.startsWith("/api/users/me/group-tasks")) {
          return json(200, { items: [], pagination: { page: 1, limit: 20, total: 0 } });
        }
        return json(404, null);
      }),
    );

    render(
      <MemoryRouter initialEntries={["/calendar"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/calendar" element={<CalendarRoute />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // Error -> Try again recovers CalendarPage
    expect(await screen.findByText("Calendar load error")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("button", { name: /Overflow Slot Task 1/ })).toBeInTheDocument();
    // Undated task must NOT appear on Calendar (AC-012-1)
    expect(screen.queryByText(/No Deadline Personal Task/)).not.toBeInTheDocument();

    // AC-012-4: +1 more & View all opens CalendarDayTasks -> select item opens Task details
    await user.click(screen.getByRole("button", { name: "View all" }));
    const dayListDialog = screen.getByRole("dialog", { name: /23:00–23:59/ });
    expect(within(dayListDialog).getByText("4 tasks due")).toBeInTheDocument();
    await user.click(within(dayListDialog).getByRole("button", { name: /Overflow Slot Task 4/ }));
    expect(await screen.findByRole("dialog", { name: "Task details" })).toHaveTextContent(
      "Overflow Slot Task 4",
    );
  });

  it("[TECH] isolates TimeBlockModal, UnscheduledTasksCard states, and TimeBlockGrid schedule task toggle", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onDelete = vi.fn();
    const onClose = vi.fn();
    const onQuickSchedule = vi.fn();
    const onToggle = vi.fn();
    const onRetry = vi.fn();

    const sampleTasks: TaskItem[] = [
      {
        id: "t1",
        title: "Deep Research",
        status: "todo",
        importance: "important",
        dueDate: "2026-12-30",
        dueTime: null,
        dueLabel: "2026-12-30",
        isOverdue: false,
        createdAt: "2026-12-29T00:00:00Z",
        updatedAt: "2026-12-29T00:00:00Z",
        subtasks: [],
      },
    ];

    const existingBlocks: TimeBlockItem[] = [
      {
        id: "blk-1",
        title: "Protected Deep Work",
        date: "2026-12-30",
        startTime: "09:00",
        endTime: "10:30",
        category: "deep_work",
        priority: "high",
        completed: false,
        isProtected: true,
        dndAuto: true,
        source: "pulseflow",
        createdAt: "2026-12-30T00:00:00Z",
        updatedAt: "2026-12-30T00:00:00Z",
      },
    ];

    const { rerender } = render(
      <>
        <UnscheduledTasksCard
          tasks={[]}
          scheduledTaskIds={new Set()}
          status="error"
          errorMessage="Backlog offline"
          onRetry={onRetry}
          onQuickSchedule={onQuickSchedule}
          onToggleTaskCompleted={onToggle}
        />
        <TimeBlockModal
          initialBlock={existingBlocks[0]}
          tasks={sampleTasks}
          existingBlocks={existingBlocks}
          autoDeclineDeepWork
          onClose={onClose}
          onSave={onSave}
          onDelete={onDelete}
        />
        <TimeBlockGrid
          viewMode="schedule"
          selectedDate="2026-12-30"
          todayStr="2026-12-30"
          nowMinutes={600}
          blocks={[]}
          tasks={sampleTasks}
          onSelectDate={vi.fn()}
          onChangeViewMode={vi.fn()}
          onCreateAtSlot={vi.fn()}
          onEditBlock={vi.fn()}
          onToggleBlockCompleted={vi.fn()}
          onMoveBlock={vi.fn()}
          onDropTask={vi.fn()}
          onToggleTaskCompleted={onToggle}
        />
      </>,
    );

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    // Toggle task completion inside TimeBlockGrid schedule view
    await user.click(screen.getByRole("checkbox", { name: "Mark task Deep Research complete" }));
    expect(onToggle).toHaveBeenCalledWith("t1");

    // Delete Block on existing TimeBlockModal
    await user.click(screen.getByRole("button", { name: "Delete Block" }));
    expect(onDelete).toHaveBeenCalledWith("blk-1");

    // Re-render modal in create mode (fresh key so initial state resets) + ready UnscheduledTasksCard
    rerender(
      <>
        <UnscheduledTasksCard
          tasks={sampleTasks}
          scheduledTaskIds={new Set()}
          status="ready"
          errorMessage=""
          onRetry={onRetry}
          onQuickSchedule={onQuickSchedule}
          onToggleTaskCompleted={onToggle}
        />
        <TimeBlockModal
          key="create-modal"
          initialBlock={null}
          prefill={{ date: "2026-12-30", startTime: "09:30", endTime: "10:30" }}
          tasks={sampleTasks}
          existingBlocks={existingBlocks}
          autoDeclineDeepWork
          onClose={onClose}
          onSave={onSave}
        />
      </>,
    );

    await user.click(screen.getByRole("button", { name: "+ Block" }));
    expect(onQuickSchedule).toHaveBeenCalledWith(sampleTasks[0]);

    // TimeBlockModal validates whitespace title, invalid Meet URL & Focus Shield overlap
    await user.type(screen.getByLabelText(/Block Title/i), "   ");
    await user.click(screen.getByRole("button", { name: "Create Time Block" }));
    expect(screen.getByText("Please enter a block title.")).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/Block Title/i));
    await user.selectOptions(screen.getByLabelText(/Link to Personal Task/i), "t1");
    expect(screen.getByLabelText(/Block Title/i)).toHaveValue("Deep Research");
    expect(
      screen.getByText(/Focus Shield warning: overlaps protected Deep Work block/i),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Category"), "meeting");
    await user.type(screen.getByLabelText(/Meeting URL/i), "ftp://bad-url");
    await user.click(screen.getByRole("button", { name: "Create Time Block" }));
    expect(screen.getByText("Meeting URL must start with http:// or https://.")).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/Meeting URL/i));
    await user.type(screen.getByLabelText(/Meeting URL/i), "https://meet.google.com/abc");
    await user.click(screen.getByRole("button", { name: "Create Time Block" }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0]).toMatchObject({
      title: "Deep Research",
      linkedTaskId: "t1",
      category: "meeting",
      meetingUrl: "https://meet.google.com/abc",
    });
    expect(addDays("2026-12-30", 1)).toBe("2026-12-31");
  });
});
