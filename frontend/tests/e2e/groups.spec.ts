import { expect, test, type Page, type Route } from "@playwright/test";

const hostUser = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "host@example.test",
  displayName: "Host User",
  avatarUrl: null,
  username: "host_user",
  createdAt: "2026-01-01T00:00:00.000Z",
  personalView: "TIME",
};

const hostGroupId = "22222222-2222-4222-8222-222222222222";
const workerGroupId = "33333333-3333-4333-8333-333333333333";
const assignedTaskId = "44444444-4444-4444-8444-444444444444";
const hostMember = {
  id: hostUser.id,
  username: hostUser.username,
  displayName: hostUser.displayName,
  avatarUrl: null,
};

type GroupFixture = {
  id: string;
  name: string;
  description: string;
  hostId: string;
  role: "HOST" | "WORKER";
  joinedAt: string;
  createdAt: string;
  updatedAt: string;
  memberCount: number;
  openTaskCount: number;
  members: typeof hostMember[];
  stats: {
    total: number;
    done: number;
    inProgress: number;
    overdue: number;
    nextOverdueDeadline: string | null;
    dueToday: number;
    doneToday: number;
  };
};

function groupFixture(
  id: string,
  name: string,
  role: GroupFixture["role"],
  description = `${name} description`,
): GroupFixture {
  return {
    id,
    name,
    description,
    hostId: hostUser.id,
    role,
    joinedAt: "2026-01-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    memberCount: 1,
    openTaskCount: 1,
    members: [hostMember],
    stats: {
      total: 1,
      done: 0,
      inProgress: 0,
      overdue: 0,
      nextOverdueDeadline: null,
      dueToday: 0,
      doneToday: 0,
    },
  };
}

function envelope(data: unknown, status = 200, message = "Success") {
  return { status, message, data };
}

async function fulfillJson(route: Route, data: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(envelope(data, status)),
  });
}

async function mockAuthenticatedShell(page: Page) {
  await page.route("**/api/auth/me", (route) =>
    fulfillJson(route, { user: hostUser }),
  );
  await page.route("**/api/tasks", (route) => fulfillJson(route, []));
}

async function mockGroupEvents(page: Page) {
  await page.route(/\/api\/groups\/[^/]+\/events$/, (route) =>
    route.fulfill({
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
      body: ": connected\n\n",
    }),
  );
}

async function mockAssignedTaskEvents(page: Page) {
  await page.route("**/api/users/me/group-tasks/events", (route) =>
    route.fulfill({
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
      body: ": connected\n\n",
    }),
  );
}

function assignedTask(index: number) {
  return {
    id: `55555555-5555-4555-8555-${String(index).padStart(12, "0")}`,
    groupId: hostGroupId,
    groupName: "Research Team",
    title: `Assigned task ${index}`,
    description: null,
    status: "TODO" as const,
    deadline: `2027-01-${String((index % 28) + 1).padStart(2, "0")}T09:00:00.000Z`,
    isOverdue: false,
    assignee: hostMember,
    subtasks: [],
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };
}

test("[AC-032-1][AC-032-2][AC-032-3] My Teams filters by role and team name", async ({
  page,
}) => {
  // Given
  await mockAuthenticatedShell(page);
  await page.route("**/api/groups", (route) =>
    fulfillJson(route, [
      groupFixture(hostGroupId, "Alpha Project", "HOST"),
      groupFixture(workerGroupId, "Design Crew", "WORKER"),
    ]),
  );

  // When
  await page.goto("/team/tasks");
  await expect(page.getByRole("heading", { name: /My Teams/ })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Alpha Project" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Invite member" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open team" })).toBeVisible();
  await page.getByRole("tab", { name: /Joined Teams/ }).click();
  await expect(page.getByRole("button", { name: "Invite member" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Open team" })).toBeVisible();

  // Then
  await expect(
    page.getByRole("heading", { name: "Design Crew" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Alpha Project" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Create team" }),
  ).toHaveCount(0);

  // When
  await page.getByRole("searchbox", { name: "Search teams" }).fill("missing");

  // Then
  await expect(page.getByRole("status")).toContainText(
    "No teams match your search.",
  );
});

test("[AC-014-1] Host creates a team and the request is trimmed", async ({
  page,
}) => {
  // Given
  await mockAuthenticatedShell(page);
  let groups = [groupFixture(hostGroupId, "Existing Team", "HOST")];
  let submittedBody: unknown;
  await page.route("**/api/groups", async (route) => {
    if (route.request().method() === "POST") {
      submittedBody = route.request().postDataJSON();
      groups = [
        ...groups,
        groupFixture(workerGroupId, "New Team", "HOST", "A new group"),
      ];
      await fulfillJson(route, { id: workerGroupId }, 201);
      return;
    }
    await fulfillJson(route, groups);
  });

  // When
  await page.goto("/team/tasks");
  await page.getByRole("button", { name: "Create team" }).click();
  const dialog = page.getByRole("dialog", { name: "Create team" });
  await dialog.getByLabel("Team name").fill("  New Team  ");
  await dialog.getByLabel("Description").fill("A new group");
  await dialog.getByRole("button", { name: "Create team" }).click();

  // Then
  await expect(page.getByRole("heading", { name: "New Team" })).toBeVisible();
  expect(submittedBody).toEqual({
    name: "New Team",
    description: "A new group",
  });

  // When
  await page.getByRole("button", { name: "Create team" }).click();
  const emptyNameDialog = page.getByRole("dialog", { name: "Create team" });
  await emptyNameDialog.getByLabel("Team name").fill("   ");

  // Then
  await expect(
    emptyNameDialog.getByRole("button", { name: "Create team" }),
  ).toBeDisabled();
});

test("[AC-014-1] Failed team creation reports an error without showing a new team", async ({
  page,
}) => {
  // Given
  await mockAuthenticatedShell(page);
  await page.route("**/api/groups", async (route) => {
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          status: 500,
          message: "Could not create group.",
          data: null,
        }),
      });
      return;
    }
    await fulfillJson(route, []);
  });

  // When
  await page.goto("/team/tasks");
  await page.getByRole("button", { name: "Create team" }).click();
  const dialog = page.getByRole("dialog", { name: "Create team" });
  await dialog.getByLabel("Team name").fill("Unavailable Team");
  await dialog.getByRole("button", { name: "Create team" }).click();

  // Then
  await expect(dialog.getByRole("alert")).toHaveText("Could not create group.");
  await expect(
    page.getByRole("heading", { name: "Unavailable Team" }),
  ).toHaveCount(0);
});

test("[AC-020-4] Team workspace route renders the current group task page", async ({
  page,
}) => {
  // Given
  const group = groupFixture(hostGroupId, "Alpha Project", "HOST");
  await mockAuthenticatedShell(page);
  await mockGroupEvents(page);
  await page.route("**/api/groups", (route) =>
    fulfillJson(route, [group]),
  );
  await page.route(/\/api\/groups\/[^/]+\/members$/, (route) =>
    fulfillJson(route, [hostMember]),
  );
  await page.route(/\/api\/groups\/[^/]+\/tasks\?.*$/, (route) =>
    fulfillJson(route, {
      items: [
        {
          id: assignedTaskId,
          groupId: hostGroupId,
          title: "Prepare the kickoff",
          description: "Review the project brief",
          status: "TODO",
          deadline: null,
          isOverdue: false,
          assignee: hostMember,
          subtasks: [],
          createdAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      ],
      pagination: { page: 1, limit: 20, total: 1 },
    }),
  );

  // When
  await page.goto(`/team/groups/${hostGroupId}/tasks`);

  // Then
  await expect(page).toHaveURL(
    new RegExp(`/team/groups/${hostGroupId}/tasks$`),
  );
  await expect(
    page.getByRole("heading", { name: "Team Tasks" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Prepare the kickoff",
      exact: true,
    }),
  ).toBeVisible();
});

test("[AC-026-1][AC-026-3] Assigned group tasks show subtasks and link to their source team", async ({
  page,
}) => {
  // Given
  const group = groupFixture(hostGroupId, "Research Team", "HOST");
  await mockAuthenticatedShell(page);
  await mockAssignedTaskEvents(page);
  await mockGroupEvents(page);
  await page.route("**/api/groups", (route) =>
    fulfillJson(route, [group]),
  );
  await page.route(/\/api\/groups\/[^/]+\/members$/, (route) =>
    fulfillJson(route, [hostMember]),
  );
  await page.route(/\/api\/groups\/[^/]+\/tasks\?.*$/, (route) =>
    fulfillJson(route, {
      items: [],
      pagination: { page: 1, limit: 20, total: 0 },
    }),
  );
  await page.route(/\/api\/users\/me\/group-tasks\?.*$/, (route) =>
    fulfillJson(route, {
      items: [
        {
          ...assignedTask(1),
          id: assignedTaskId,
          title: "Prepare research summary",
          subtasks: [
            {
              id: "66666666-6666-4666-8666-666666666666",
              title: "Collect references",
              titleVersion: 1,
              status: "IN_PROGRESS",
            },
          ],
        },
      ],
      pagination: { page: 1, limit: 20, total: 1 },
    }),
  );

  // When
  await page.goto("/group-tasks");

  // Then
  await expect(
    page.getByRole("heading", { name: "Group Tasks" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Prepare research summary" }),
  ).toBeVisible();
  await expect(page.getByText("Research Team")).toBeVisible();

  // When
  await page.getByRole("button", {
    name: "Expand subtasks for Prepare research summary",
  }).click();

  // Then
  await expect(page.getByText("Collect references")).toBeVisible();
  await expect(page.getByText("In progress")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Open in team/ }),
  ).toHaveAttribute("href", `/team/groups/${hostGroupId}/tasks`);
});

test("[AC-026-6] Assigned task date filter and pagination use the frontend API query", async ({
  page,
}) => {
  // Given
  await mockAuthenticatedShell(page);
  await mockAssignedTaskEvents(page);
  const requests: URL[] = [];
  await page.route(/\/api\/users\/me\/group-tasks(?:\?.*)?$/, async (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    const currentPage = Number(url.searchParams.get("page") ?? "1");
    const allTasks = Array.from({ length: 21 }, (_, index) =>
      assignedTask(index + 1),
    );
    const start = url.searchParams.get("startDate");
    const end = url.searchParams.get("endDate");
    const matchingTasks = allTasks.filter((task) => {
      const date = task.deadline.slice(0, 10);
      return (!start || date >= start) && (!end || date <= end);
    });
    const items = matchingTasks.slice((currentPage - 1) * 20, currentPage * 20);
    await fulfillJson(route, {
      items,
      pagination: { page: currentPage, limit: 20, total: matchingTasks.length },
    });
  });

  // When
  await page.goto("/group-tasks");
  // DateField is a button with a calendar popover, not a native date input.
  for (const [label, date] of [["Start date", "2027-01-01"], ["End date", "2027-01-31"]]) {
    const field = page.getByRole("button", { name: label, exact: true });
    await field.click();
    const picker = page.getByRole("dialog", { name: label, exact: true });
    await picker.getByLabel("Year").fill(date.slice(0, 4));
    await picker.getByLabel("Year").press("Tab");
    await picker.getByLabel("Month").selectOption(String(Number(date.slice(5, 7))));
    await picker.getByRole("button", { name: date, exact: true }).click();
    await expect(field).toContainText(date.split("-").reverse().join("/"));
  }
  await page.getByRole("button", { name: "Search" }).click();

  // Then
  await expect(
    page.getByRole("heading", { name: "Assigned task 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Assigned task pages" }),
  ).toContainText("Page 1 of 2 · 21 tasks");
  await expect
    .poll(() =>
      requests.some(
        (url) =>
          url.searchParams.get("startDate") === "2027-01-01" &&
          url.searchParams.get("endDate") === "2027-01-31" &&
          url.searchParams.get("page") === "1",
      ),
    )
    .toBe(true);

  // When
  await page
    .getByRole("navigation", { name: "Assigned task pages" })
    .getByRole("button", { name: "Next" })
    .click();

  // Then
  await expect(
    page.getByRole("heading", { name: "Assigned task 21" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Assigned task 1", exact: true }),
  ).toHaveCount(0);
  await expect
    .poll(() =>
      requests.some(
        (url) =>
          url.searchParams.get("startDate") === "2027-01-01" &&
          url.searchParams.get("endDate") === "2027-01-31" &&
          url.searchParams.get("page") === "2",
      ),
    )
    .toBe(true);
});

test("[AC-026-5] Assigned group tasks show an empty state when there are no results", async ({
  page,
}) => {
  // Given
  await mockAuthenticatedShell(page);
  await mockAssignedTaskEvents(page);
  await page.route(/\/api\/users\/me\/group-tasks(?:\?.*)?$/, (route) =>
    fulfillJson(route, {
      items: [],
      pagination: { page: 1, limit: 20, total: 0 },
    }),
  );

  // When
  await page.goto("/group-tasks");

  // Then
  await expect(page.getByText("No assigned tasks found.")).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Assigned task pages" }),
  ).toContainText("Page 1 of 1 · 0 tasks");
});

test("[AC-026-4] reassigned task disappears after assigned-task SSE refresh", async ({ page }) => {
  await mockAuthenticatedShell(page);
  let items = [assignedTask(1)];
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/api\/users\/me\/group-tasks(?:\?.*)?$/, route =>
    fulfillJson(route, { items, pagination: { page: 1, limit: 20, total: items.length } }),
  );
  await page.route("**/api/users/me/group-tasks/events", async route => {
    await gate;
    await route.fulfill({
      status: 200,
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
      body: "event: assigned-tasks.changed\ndata: {}\n\n",
    });
  });
  try {
    await page.goto("/group-tasks", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Assigned task 1", exact: true })).toBeVisible();
    items = [];
    release();
    await expect(page.getByRole("heading", { name: "Assigned task 1", exact: true })).toHaveCount(0);
    await expect(page.getByText("No assigned tasks found.")).toBeVisible();
  } finally {
    release();
  }
});
