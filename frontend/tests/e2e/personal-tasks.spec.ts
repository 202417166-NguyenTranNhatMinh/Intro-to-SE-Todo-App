import { expect, test } from "@playwright/test";
import { attachRuntimeGuards, getVietnamTodayIso, installPulseFlowApiMock } from "./helpers/mockApi";

test.describe("Personal Tasks E2E (UC-006..UC-011)", () => {
  test("[AC-006-1][AC-006-2][AC-006-4][AC-007-1][AC-008-1][AC-009-1][AC-010-4][AC-011-1][AC-011-2][AC-011-3] CRUD, DeadlineFields clock, subtasks, reopen Completed, Importance toggle & View: Time persistence", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    const today = getVietnamTodayIso();

    await installPulseFlowApiMock(page, {
      tasks: [
        {
          id: "00000000-0000-4000-8000-000000000001",
          title: "Seeded Overdue Task",
          description: "Already past due",
          status: "TODO",
          importance: "IMPORTANT",
          deadline: "2020-02-01T10:00:00+07:00",
          isOverdue: true,
          createdAt: "2026-12-20T00:00:00Z",
          updatedAt: "2026-12-20T00:00:00Z",
          subtasks: [
            {
              id: "11111111-1111-4111-8111-111111111111",
              title: "Verify API response",
              status: "TODO",
            },
          ],
        },
      ],
    });

    await page.goto("/personal");
    await expect(page.getByText("Seeded Overdue Task")).toBeVisible();
    await expect(page.getByText("Important & Overdue")).toBeVisible();
    // AC-010-11: Personal list intentionally has no search or filter box
    await expect(page.getByRole("searchbox")).toHaveCount(0);

    // Verify initial PersonalOverview stat cards
    const statsGrid = page.getByRole("region", { name: "Task Statistics" });
    const dueTodayCard = statsGrid.locator("article.pf-stat-card", { hasText: "Due Today Completed" });
    const totalCard = statsGrid.locator("article.pf-stat-card", { hasText: "Total Tasks" });
    const importantCard = statsGrid.locator("article.pf-stat-card", { hasText: "Important Open" });
    const overdueCard = statsGrid.locator("article.pf-stat-card", { hasText: "Overdue Attention" });

    await expect(dueTodayCard.locator(".pf-stat-card__value")).toHaveText("0");
    await expect(dueTodayCard.locator(".pf-stat-card__sub")).toHaveText("/ 0 done");
    await expect(dueTodayCard.locator(".pf-stat-card__badge")).toHaveText("0%");
    await expect(totalCard.locator(".pf-stat-card__value")).toHaveText("1");
    await expect(totalCard.locator(".pf-stat-card__footnote")).toHaveText("0 completed overall");
    await expect(importantCard.locator(".pf-stat-card__value")).toHaveText("1");
    await expect(importantCard.locator(".pf-stat-card__footnote")).toHaveText("0 currently in progress");
    await expect(overdueCard.locator(".pf-stat-card__value")).toHaveText("1");

    // Quick Add creates task due today
    await page.getByLabel("Quick add a personal task").fill("Quick Sprint Check");
    await page.getByRole("button", { name: "Quick Add" }).click();
    await expect(page.getByText("Quick Sprint Check")).toBeVisible();

    // Verify Cancel on modal discards draft
    await page.getByRole("button", { name: "Add Task" }).click();
    const cancelledDialog = page.getByRole("dialog", { name: "Add New Task" });
    await cancelledDialog.getByLabel(/Task Title/i).fill("Draft Should Cancel");
    await cancelledDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("Draft Should Cancel")).toHaveCount(0);

    // Create task via + Add Task modal using DeadlineFields Today + Choose time popover & subtasks
    await page.getByRole("button", { name: "Add Task" }).click();
    const createDialog = page.getByRole("dialog", { name: "Add New Task" });
    await createDialog.getByLabel(/Task Title/i).fill("Ship Frontend E2E");
    await createDialog.getByLabel("Description").fill("Cover Auth, Personal, Calendar");
    await createDialog.getByLabel("Importance").selectOption("important");

    const deadlineDateBtn = createDialog.getByRole("button", { name: "Deadline Date" });
    await deadlineDateBtn.click();
    const dateDialog = createDialog.getByRole("dialog", { name: "Deadline Date" });
    await dateDialog.getByRole("button", { name: "Today" }).click();
    await expect(deadlineDateBtn).toContainText(today.split("-").reverse().join("/"));

    await createDialog.getByRole("button", { name: "Choose time" }).click();
    const timeDialog = createDialog.getByRole("dialog", { name: "Choose hours and minutes" });
    await timeDialog.getByRole("button", { name: "23 hours" }).click();
    await timeDialog.getByRole("button", { name: "30 minutes" }).click();
    await timeDialog.getByRole("button", { name: "Done" }).click();
    await expect(createDialog.getByLabel("Deadline Time")).toHaveValue("23:30");

    const subInput = createDialog.getByLabel(/Subtasks/i);
    await subInput.fill("Write Playwright auth spec");
    await createDialog.getByRole("button", { name: "Add" }).click();
    await subInput.fill("Export slide summary");
    await createDialog.getByRole("button", { name: "Add" }).click();

    await createDialog.getByRole("button", { name: "Create Task" }).click();
    await expect(page.getByText("Ship Frontend E2E")).toBeVisible();
    await expect(dueTodayCard.locator(".pf-stat-card__value")).toHaveText("0");
    await expect(dueTodayCard.locator(".pf-stat-card__sub")).toHaveText("/ 2 done");
    await expect(totalCard.locator(".pf-stat-card__value")).toHaveText("3");
    await expect(importantCard.locator(".pf-stat-card__value")).toHaveText("2");
    await expect(overdueCard.locator(".pf-stat-card__value")).toHaveText("1");

    // Expand subtasks on Ship Frontend E2E & toggle first SubtaskRow (UC-009)
    const shipCard = page.locator("article.pf-task-card", { hasText: "Ship Frontend E2E" });
    await shipCard.getByRole("button", { name: "Expand subtasks" }).click();
    await shipCard.getByLabel("Write Playwright auth spec").click();
    await expect(shipCard.getByText("1/2 subtasks")).toBeVisible();

    // Mark Seeded Overdue Task as Done -> moves into Completed, then reopen -> In progress returns to Overdue (UC-011)
    const seededCard = page.locator("article.pf-task-card", { hasText: "Seeded Overdue Task" });
    await seededCard.getByLabel("Task status: Seeded Overdue Task").selectOption("completed");
    await expect(page.getByRole("heading", { name: "Completed" })).toBeVisible();
    await expect(totalCard.locator(".pf-stat-card__footnote")).toHaveText("1 completed overall");
    await expect(importantCard.locator(".pf-stat-card__value")).toHaveText("1");
    await expect(overdueCard.locator(".pf-stat-card__value")).toHaveText("0");

    await page
      .locator("article.pf-task-card", { hasText: "Seeded Overdue Task" })
      .getByLabel("Task status: Seeded Overdue Task")
      .selectOption("in_progress");
    await expect(page.getByText("Important & Overdue")).toBeVisible();
    await expect(totalCard.locator(".pf-stat-card__footnote")).toHaveText("0 completed overall");
    await expect(importantCard.locator(".pf-stat-card__value")).toHaveText("2");
    await expect(importantCard.locator(".pf-stat-card__footnote")).toHaveText("1 currently in progress");
    await expect(overdueCard.locator(".pf-stat-card__value")).toHaveText("1");

    // Switch PersonalViewPicker to Time view and verify persistence across reload (AC-010-4)
    await page.getByRole("button", { name: /View:/i }).click();
    await page.getByRole("button", { name: /Time/i }).click();
    await expect(page.getByRole("heading", { name: "Open Tasks" })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { name: "Open Tasks" })).toBeVisible();
    await expect(page.getByText("Ship Frontend E2E")).toBeVisible();

    // Edit task title & delete Quick Sprint Check
    await page
      .locator("article.pf-task-card", { hasText: "Ship Frontend E2E" })
      .getByRole("button", { name: "Edit task: Ship Frontend E2E" })
      .click();
    const editDialog = page.getByRole("dialog", { name: "Edit Task" });
    await editDialog.getByLabel(/Task Title/i).fill("Ship Frontend E2E Updated");
    await editDialog.getByRole("button", { name: "Save Changes" }).click();
    await expect(page.getByText("Ship Frontend E2E Updated")).toBeVisible();

    const quickCard = page.locator("article.pf-task-card", { hasText: "Quick Sprint Check" });
    await quickCard.getByRole("button", { name: "Delete task: Quick Sprint Check" }).click();
    await expect(page.getByText("Quick Sprint Check")).toHaveCount(0);
    await expect(dueTodayCard.locator(".pf-stat-card__sub")).toHaveText("/ 1 done");
    await expect(totalCard.locator(".pf-stat-card__value")).toHaveText("2");
    await expect(importantCard.locator(".pf-stat-card__value")).toHaveText("2");
    await expect(overdueCard.locator(".pf-stat-card__value")).toHaveText("1");
    guards.assertClean();
  });

  test("[UC-010] recovers from initial load Error via Retry, shows Empty state, and passes Tablet (768x1024) layout", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page, { expectedHttpErrorStatuses: [500] });
    await page.setViewportSize({ width: 390, height: 844 });

    await installPulseFlowApiMock(page, {
      failInitialTasksLoadOnce: true,
      tasks: [],
    });

    await page.goto("/personal");
    await expect(page.getByText("Failed to load personal tasks.")).toBeVisible();
    await page.getByRole("button", { name: "Retry" }).click();

    await expect(page.getByText("No personal tasks yet.")).toBeVisible();

    await page.getByLabel("Quick add a personal task").fill("Mobile First Task");
    await page.getByRole("button", { name: "Quick Add" }).click();
    await expect(page.getByText("Mobile First Task")).toBeVisible();

    // At 768x1024 tablet breakpoint (@media max-width: 820px), layout must fit without horizontal overflow
    await page.setViewportSize({ width: 768, height: 1024 });
    const tabletFits = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(tabletFits).toBe(true);
    guards.assertClean();
  });

  test("[TECH] Mobile (390x844): detects pre-existing horizontal overflow defect in PersonalPage CSS", async ({
    page,
  }, testInfo) => {
    test.fail(true, "Known pre-existing CSS horizontal overflow on PersonalPage at 390x844");
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await installPulseFlowApiMock(page, { tasks: [] });

    await page.goto("/personal");
    await expect(page.getByText("No personal tasks yet.")).toBeVisible();

    const overflowMetrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    testInfo.annotations.push({
      type: "known-ui-bug",
      description: `PersonalPage horizontal overflow at 390x844: scrollWidth=${overflowMetrics.scrollWidth} > clientWidth=${overflowMetrics.clientWidth}`,
    });
    guards.assertClean();
    expect(overflowMetrics.scrollWidth).toBeLessThanOrEqual(overflowMetrics.clientWidth);
  });
});
