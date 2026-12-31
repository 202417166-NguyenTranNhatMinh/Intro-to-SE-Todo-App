import { expect, test } from "@playwright/test";
import { attachRuntimeGuards, getVietnamTodayIso, installPulseFlowApiMock } from "./helpers/mockApi";

test.describe("Personal Calendar E2E (UC-012, AC-012-1..6, AC-012-3-G)", () => {
  test("[AC-012-1][AC-012-2][AC-012-3][AC-012-5] excludes undated items, navigates controls & MiniMonth, inspects details & syncs My Tasks -> Calendar", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    const today = getVietnamTodayIso();

    await installPulseFlowApiMock(page, {
      tasks: [
        {
          id: "00000000-0000-4000-8000-000000000010",
          title: "Undated Hidden Task",
          description: "Should not appear on Calendar",
          status: "TODO",
          importance: "NORMAL",
          deadline: null,
          isOverdue: false,
          createdAt: "2026-12-29T00:00:00Z",
          updatedAt: "2026-12-29T00:00:00Z",
          subtasks: [],
        },
        {
          id: "00000000-0000-4000-8000-000000000011",
          title: "Prepare SE Slides",
          description: "Export test cases table",
          status: "TODO",
          importance: "IMPORTANT",
          deadline: `${today}T22:30:00+07:00`,
          isOverdue: false,
          createdAt: "2026-12-29T00:00:00Z",
          updatedAt: "2026-12-29T00:00:00Z",
          subtasks: [{ id: "sub-1", title: "Review metrics", status: "DONE" }],
        },
        {
          id: "00000000-0000-4000-8000-000000000012",
          title: "Morning Overdue Check",
          description: "Already past morning hour",
          status: "TODO",
          importance: "NORMAL",
          deadline: `${today}T01:00:00+07:00`,
          isOverdue: true,
          createdAt: "2026-12-29T00:00:00Z",
          updatedAt: "2026-12-29T00:00:00Z",
          subtasks: [],
        },
      ],
      groupTasks: [
        {
          id: "00000000-0000-4000-8000-000000000022",
          groupId: "grp-se-8",
          groupName: "SE Team 8",
          title: "Group Milestone Demo",
          description: "Run E2E walkthrough",
          status: "IN_PROGRESS",
          deadline: `${today}T23:00:00+07:00`,
          isOverdue: false,
          createdAt: "2026-12-29T00:00:00Z",
          updatedAt: "2026-12-29T00:00:00Z",
          assignee: { id: "u1", displayName: "Hang Le", username: "hang_le" },
          subtasks: [{ id: "sub-g1", title: "Share deck", status: "TODO" }],
        },
      ],
    });

    await page.goto("/calendar");
    await expect(page.getByRole("heading", { name: "Personal Calendar" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Prepare SE Slides/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Group Milestone Demo/ })).toBeVisible();
    // AC-012-1: undated tasks do not appear on Calendar
    await expect(page.getByText("Undated Hidden Task")).toHaveCount(0);
    // AC-012-5: overdue task renders overdue highlight class
    await expect(page.getByRole("button", { name: /Morning Overdue Check/ })).toHaveClass(
      /cal-task-overdue/,
    );

    // AC-012-6: Day at a glance shows 3Due, 0Done
    const summary = page.getByLabel("Selected day task summary");
    await expect(summary.getByText("3Due")).toBeVisible();
    await expect(summary.getByText("0Done")).toBeVisible();

    // CalendarControlsBar Next/Previous/Today navigation
    const rangeHeading = page.locator(".cal-range-title");
    const initialTitle = await rangeHeading.textContent();
    await page.getByRole("button", { name: "Next period" }).click();
    await expect(rangeHeading).not.toHaveText(initialTitle ?? "");
    await page.getByRole("button", { name: "Today" }).click();
    await expect(rangeHeading).toHaveText(initialTitle ?? "");

    // MiniMonthCalendar: click another day with 0 tasks -> Day at a glance empty state
    const otherDay = page
      .locator(".cal-mini-day:not(.cal-mini-day--muted)")
      .filter({ hasNotText: new RegExp(`^${Number(today.slice(8, 10))}$`) })
      .first();
    await otherDay.click();
    await expect(summary.getByText("No tasks due")).toBeVisible();
    await page.getByRole("button", { name: "Today" }).click();

    // Switch Month -> Day tabs & inspect personal + group Task details dialogs (AC-012-3, AC-012-5)
    await page.getByRole("tab", { name: "Month" }).click();
    await expect(page.getByLabel("Monthly calendar view")).toBeVisible();

    await page.getByRole("tab", { name: "Day" }).click();
    await page.getByRole("button", { name: /Prepare SE Slides/ }).click();

    const detailDialog = page.getByRole("dialog", { name: "Task details" });
    await expect(detailDialog).toBeVisible();
    await expect(detailDialog.getByText("Export test cases table")).toBeVisible();
    await expect(detailDialog.getByText("To make changes, open My Tasks.")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(detailDialog).toBeHidden();

    await page.getByRole("button", { name: /Group Milestone Demo/ }).click();
    const groupDialog = page.getByRole("dialog", { name: "Task details" });
    await expect(groupDialog.getByText("SE Team 8")).toBeVisible();
    await expect(groupDialog.getByRole("link", { name: /Open in team/i })).toHaveAttribute(
      "href",
      "/team/groups/grp-se-8/tasks",
    );
    await groupDialog.getByRole("button", { name: "Close" }).click();

    // Cancel in New Task modal discards draft; Save creates scheduled item
    await page.getByRole("button", { name: "New Task" }).click();
    const cancelledDialog = page.getByRole("dialog", { name: "Add New Task" });
    await cancelledDialog.getByLabel(/Task Title/i).fill("Cancelled Calendar Task");
    await cancelledDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("Cancelled Calendar Task")).toHaveCount(0);

    await page.getByRole("button", { name: "New Task" }).click();
    const addDialog = page.getByRole("dialog", { name: "Add New Task" });
    await addDialog.getByLabel(/Task Title/i).fill("New Scheduled Item");
    await addDialog.getByRole("button", { name: "Create Task" }).click();
    await expect(page.getByRole("button", { name: /New Scheduled Item/ })).toBeVisible();
    await expect(summary.getByText("4Due")).toBeVisible();

    // AC-012-2: Navigate to My Tasks, complete Morning Overdue Check, return to Calendar -> Day at a glance syncs Done count
    await page.getByRole("link", { name: /My Tasks/ }).click();
    await expect(page).toHaveURL(/\/personal$/);
    await page.getByLabel("Mark as done: Morning Overdue Check").click();

    await page.getByRole("link", { name: "Calendar" }).click();
    await expect(page).toHaveURL(/\/calendar$/);
    await expect(page.getByLabel("Selected day task summary").getByText("1Done")).toBeVisible();
    guards.assertClean();
  });

  test("[AC-012-4] opens CalendarDayTasks via View all in Week & Month views and navigates into Task details", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    const today = getVietnamTodayIso();

    await installPulseFlowApiMock(page, {
      tasks: [1, 2, 3, 4].map((idx) => ({
        id: `00000000-0000-4000-8000-00000000004${idx}`,
        title: `Overflow Slot Task ${idx}`,
        description: `Details for overflow item ${idx}`,
        status: "TODO" as const,
        importance: "NORMAL" as const,
        deadline: `${today}T23:${10 + idx}:00+07:00`,
        isOverdue: false,
        createdAt: "2026-12-29T00:00:00Z",
        updatedAt: "2026-12-29T00:00:00Z",
        subtasks: [],
      })),
    });

    await page.goto("/calendar");
    await expect(page.getByRole("button", { name: /Overflow Slot Task 1/ })).toBeVisible();
    await expect(page.getByText("+1 more")).toBeVisible();

    // Week view: View all opens hourly CalendarDayTasks dialog -> click 4th task opens Task details
    await page.getByRole("button", { name: "View all" }).click();
    const hourDialog = page.getByRole("dialog", { name: /23:00–23:59/ });
    await expect(hourDialog).toBeVisible();
    await expect(hourDialog.getByText("4 tasks due")).toBeVisible();
    await hourDialog.getByRole("button", { name: /Overflow Slot Task 4/ }).click();

    const detailDialog = page.getByRole("dialog", { name: "Task details" });
    await expect(detailDialog).toBeVisible();
    await expect(detailDialog.getByText("Details for overflow item 4")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(detailDialog).toBeHidden();
    // Closing Task details returns to the underlying CalendarDayTasks list dialog
    await expect(hourDialog).toBeVisible();
    await hourDialog.getByRole("button", { name: "Close" }).click();
    await expect(hourDialog).toBeHidden();

    // Month view: View all opens full-day CalendarDayTasks dialog
    await page.getByRole("tab", { name: "Month" }).click();
    await expect(page.getByLabel("Monthly calendar view")).toBeVisible();
    await expect(page.getByText("+1 more")).toBeVisible();
    await page.getByRole("button", { name: "View all" }).click();

    const dayDialog = page.getByRole("dialog").filter({ hasText: "4 tasks due" });
    await expect(dayDialog).toBeVisible();
    await dayDialog.getByRole("button", { name: /Overflow Slot Task 4/ }).click();
    await expect(page.getByRole("dialog", { name: "Task details" })).toContainText(
      "Overflow Slot Task 4",
    );
    guards.assertClean();
  });

  test("[TECH] Responsive Mobile (390x844): CalendarPage loads cleanly without runtime errors or horizontal overflow", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const today = getVietnamTodayIso();

    await installPulseFlowApiMock(page, {
      tasks: [
        {
          id: "00000000-0000-4000-8000-000000000031",
          title: "Mobile Calendar Task",
          description: null,
          status: "TODO",
          importance: "NORMAL",
          deadline: `${today}T22:00:00+07:00`,
          isOverdue: false,
          createdAt: "2026-12-29T00:00:00Z",
          updatedAt: "2026-12-29T00:00:00Z",
          subtasks: [],
        },
      ],
    });

    await page.goto("/calendar");
    await expect(page.getByRole("heading", { name: "Personal Calendar" })).toBeVisible();
    await expect(page.getByLabel("Selected day task summary")).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(overflow).toBe(true);
    guards.assertClean();
  });
});

test("[AC-012-4-G] assigned task deadline changes on the open calendar", async ({ page }) => {
  const today = getVietnamTodayIso();
  const state = await installPulseFlowApiMock(page, { groupTasks: [{
    id: "00000000-0000-4000-8000-000000000081",
    groupId: "grp-calendar", groupName: "Calendar team", title: "Moving deadline",
    description: null, status: "TODO", deadline: today + "T23:00:00+07:00",
    isOverdue: false, createdAt: "2026-12-29T00:00:00Z", updatedAt: "2026-12-29T00:00:00Z",
    assignee: { id: "u1", displayName: "Hang Le", username: "hang_le" }, subtasks: [],
  }] });
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/users/me/group-tasks/events", async route => {
    await gate;
    await route.fulfill({
      status: 200,
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
      body: "event: assigned-tasks.changed\ndata: {}\n\n",
    });
  });
  try {
    await page.goto("/calendar", { waitUntil: "domcontentloaded" });
    await page.getByRole("tab", { name: "Day" }).click();
    await expect(page.getByRole("button", { name: /Moving deadline/ })).toBeVisible();
    // Simulate the Host removing the deadline; task must disappear without navigation.
    state.groupTasks[0].deadline = null;
    release();
    await expect(page.getByRole("button", { name: /Moving deadline/ })).toHaveCount(0);
    await expect(page.getByLabel("Selected day task summary").getByText("No tasks due")).toBeVisible();
  } finally {
    release();
  }
});
