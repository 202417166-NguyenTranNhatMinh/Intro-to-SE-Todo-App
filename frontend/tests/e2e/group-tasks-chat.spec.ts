import { expect, test, type Page, type Route } from "@playwright/test";

const GROUP_ID = "22222222-2222-4222-8222-222222222222";
const HOST_ID = "11111111-1111-4111-8111-111111111111";
const WORKER_ID = "33333333-3333-4333-8333-333333333333";
const TASK_ID = "44444444-4444-4444-8444-444444444444";
const SECOND_TASK_ID = "44444444-4444-4444-8444-000000000002";
const SUBTASK_ID = "88888888-8888-4888-8888-888888888888";

type Member = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

type Subtask = {
  id: string;
  title: string;
  titleVersion: number;
  status: "TODO" | "IN_PROGRESS" | "DONE";
};

type Task = {
  id: string;
  groupId: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  deadline: string | null;
  isOverdue: boolean;
  assignee: Member | null;
  subtasks: Subtask[];
  createdAt: string;
  updatedAt: string;
};

type Comment = {
  id: string;
  taskId: string;
  content: string;
  createdAt: string;
  author: Member;
};

type RecordedRequest = {
  method: string;
  url: URL;
  body: unknown;
};

type GroupMockState = {
  role: "HOST" | "WORKER";
  tasks: Task[];
  comments: Comment[];
  members: Member[];
  requests: RecordedRequest[];
  nextId: number;
};

type SubtaskPatchHook = (context: {
  route: Route;
  state: GroupMockState;
  task: Task;
  subtaskId: string;
  body: Record<string, unknown>;
}) => Promise<boolean>;

type SubtaskDeleteHook = (context: {
  route: Route;
  state: GroupMockState;
  task: Task;
  subtaskId: string;
}) => Promise<boolean>;

type GroupPageOptions = {
  role?: "HOST" | "WORKER";
  tasks?: Task[];
  members?: Member[];
  comments?: Comment[];
  eventStream?: (route: Route, state: GroupMockState) => Promise<void>;
  onSubtaskPatch?: SubtaskPatchHook;
  onSubtaskDelete?: SubtaskDeleteHook;
};

const hostMember: Member = {
  id: HOST_ID,
  username: "host_user",
  displayName: "Host User",
  avatarUrl: null,
};

const workerMember: Member = {
  id: WORKER_ID,
  username: "worker_one",
  displayName: "Worker One",
  avatarUrl: null,
};

function envelope(data: unknown, status = 200, message = "Success") {
  return { status, message, data };
}

async function fulfillJson(
  route: Route,
  data: unknown,
  status = 200,
  message = "Success",
) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(envelope(data, status, message)),
  });
}

async function fulfillNoContent(route: Route) {
  await route.fulfill({ status: 204 });
}

function recordRequest(route: Route, state: GroupMockState) {
  const request = route.request();
  let body: unknown = null;
  if (request.postData()) {
    body = request.postDataJSON();
  }
  state.requests.push({
    method: request.method(),
    url: new URL(request.url()),
    body,
  });
}

function makeTask(
  id: string,
  title: string,
  options: {
    status?: Task["status"];
    assignee?: Member | null;
    subtasks?: Subtask[];
    deadline?: string | null;
  } = {},
): Task {
  return {
    id,
    groupId: GROUP_ID,
    title,
    description: null,
    status: options.status ?? "TODO",
    deadline: options.deadline ?? null,
    isOverdue: false,
    assignee: options.assignee === undefined ? hostMember : options.assignee,
    subtasks: options.subtasks ?? [],
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };
}

function makeSubtask(
  title: string,
  id = SUBTASK_ID,
  status: Subtask["status"] = "TODO",
  titleVersion = 1,
): Subtask {
  return { id, title, titleVersion, status };
}

function makeComment(
  id: string,
  content: string,
  author: Member = hostMember,
): Comment {
  return {
    id,
    taskId: TASK_ID,
    content,
    createdAt: "2026-12-30T10:15:00.000Z",
    author,
  };
}

async function mockAuthenticatedShell(page: Page, role: GroupMockState["role"] = "HOST") {
  const user = {
    ...(role === "HOST" ? hostMember : workerMember),
    email: role === "HOST" ? "host@example.test" : "worker@example.test",
    createdAt: "2026-01-01T00:00:00.000Z",
    personalView: "TIME",
  };
  await page.route("**/api/auth/me", (route) =>
    fulfillJson(route, { user }),
  );
  await page.route("**/api/tasks", (route) => fulfillJson(route, []));
}

async function setupGroupPage(
  page: Page,
  options: GroupPageOptions = {},
): Promise<GroupMockState> {
  const state: GroupMockState = {
    role: options.role ?? "HOST",
    tasks: options.tasks ?? [makeTask(TASK_ID, "Initial task")],
    comments: options.comments ?? [],
    members: options.members ?? [hostMember, workerMember],
    requests: [],
    nextId: 1,
  };

  await mockAuthenticatedShell(page, state.role);

  await page.route("**/api/groups", async (route) => {
    recordRequest(route, state);
    await fulfillJson(route, [
      {
        id: GROUP_ID,
        name: "Test Group",
        description: "Group used by the frontend E2E suite",
        hostId: HOST_ID,
        role: state.role,
        joinedAt: "2026-01-01T00:00:00.000Z",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        memberCount: state.members.length,
        openTaskCount: state.tasks.filter((task) => task.status !== "DONE").length,
        members: state.members,
        stats: {
          total: state.tasks.length,
          done: state.tasks.filter((task) => task.status === "DONE").length,
          inProgress: state.tasks.filter((task) => task.status === "IN_PROGRESS")
            .length,
          overdue: state.tasks.filter((task) => task.isOverdue).length,
          nextOverdueDeadline: null,
          dueToday: 0,
          doneToday: 0,
        },
      },
    ]);
  });

  await page.route(/\/api\/groups\/[^/]+\/members$/, async (route) => {
    recordRequest(route, state);
    await fulfillJson(route, state.members);
  });

  await page.route(/\/api\/groups\/[^/]+\/events$/, async (route) => {
    if (options.eventStream) {
      await options.eventStream(route, state);
      return;
    }
    await route.fulfill({
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
      body: ": connected\n\n",
    });
  });

  await page.route(/\/api\/groups\/[^/]+\/tasks\/[^/]+\/comments$/, async (route) => {
    recordRequest(route, state);
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON() as { content: string };
      const comment = makeComment(
        "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        body.content,
      );
      state.comments.push(comment);
      await fulfillJson(route, comment, 201);
      return;
    }
    await fulfillJson(route, state.comments);
  });

  await page.route(
    /\/api\/groups\/[^/]+\/tasks\/[^/]+\/subtasks\/[^/]+$/,
    async (route) => {
      recordRequest(route, state);
      const taskId = route.request().url().match(/\/tasks\/([^/]+)\/subtasks\//)?.[1];
      const subtaskId = route.request().url().split("/").pop() ?? "";
      const task = state.tasks.find((item) => item.id === taskId);
      if (!task) {
        await fulfillJson(route, null, 404, "Task not found");
        return;
      }

      if (route.request().method() === "DELETE") {
        if (
          options.onSubtaskDelete &&
          (await options.onSubtaskDelete({ route, state, task, subtaskId }))
        ) {
          return;
        }
        task.subtasks = task.subtasks.filter((item) => item.id !== subtaskId);
        await fulfillNoContent(route);
        return;
      }

      const body = route.request().postDataJSON() as Record<string, unknown>;
      if (
        options.onSubtaskPatch &&
        (await options.onSubtaskPatch({
          route,
          state,
          task,
          subtaskId,
          body,
        }))
      ) {
        return;
      }

      const subtask = task.subtasks.find((item) => item.id === subtaskId);
      if (!subtask) {
        await fulfillJson(route, null, 404, "Subtask not found");
        return;
      }
      if (typeof body.title === "string") {
        subtask.title = body.title;
        subtask.titleVersion += 1;
      } else if (typeof body.status === "string") {
        subtask.status = body.status as Subtask["status"];
      }
      await fulfillJson(route, subtask);
    },
  );

  await page.route(
    /\/api\/groups\/[^/]+\/tasks\/[^/]+\/status$/,
    async (route) => {
      recordRequest(route, state);
      const taskId = route.request().url().match(/\/tasks\/([^/]+)\/status$/)?.[1];
      const task = state.tasks.find((item) => item.id === taskId);
      if (!task) {
        await fulfillJson(route, null, 404, "Task not found");
        return;
      }
      const body = route.request().postDataJSON() as { status: Task["status"] };
      task.status = body.status;
      await fulfillJson(route, task);
    },
  );

  await page.route(
    /\/api\/groups\/[^/]+\/tasks\/[^/?]+$/,
    async (route) => {
      recordRequest(route, state);
      const taskId = route.request().url().split("/").pop() ?? "";
      const taskIndex = state.tasks.findIndex((item) => item.id === taskId);
      if (taskIndex < 0) {
        await fulfillJson(route, null, 404, "Task not found");
        return;
      }
      if (route.request().method() === "GET") {
        await fulfillJson(route, state.tasks[taskIndex]);
        return;
      }
      const body = route.request().postDataJSON() as Record<string, unknown>;
      const task = state.tasks[taskIndex];
      if (typeof body.title === "string") task.title = body.title;
      if (typeof body.description === "string" || body.description === null) {
        task.description = body.description as string | null;
      }
      if (typeof body.deadline === "string" || body.deadline === null) {
        task.deadline = body.deadline as string | null;
      }
      if ("assigneeId" in body) {
        task.assignee =
          typeof body.assigneeId === "string"
            ? state.members.find((member) => member.id === body.assigneeId) ?? null
            : null;
      }
      await fulfillJson(route, task);
    },
  );

  await page.route(/\/api\/groups\/[^/]+\/tasks\?.*$/, async (route) => {
    recordRequest(route, state);
    const url = new URL(route.request().url());
    const status = url.searchParams.get("status");
    const assigneeId = url.searchParams.get("assigneeId");
    const pageNumber = Number(url.searchParams.get("page") ?? "1");
    const limit = Number(url.searchParams.get("limit") ?? "20");
    let filtered = state.tasks;
    if (status) filtered = filtered.filter((task) => task.status === status);
    if (assigneeId === "unassigned") {
      filtered = filtered.filter((task) => task.assignee === null);
    } else if (assigneeId) {
      filtered = filtered.filter((task) => task.assignee?.id === assigneeId);
    }
    const offset = (pageNumber - 1) * limit;
    await fulfillJson(route, {
      items: filtered.slice(offset, offset + limit),
      pagination: { page: pageNumber, limit, total: filtered.length },
    });
  });

  await page.route(/\/api\/groups\/[^/]+\/tasks$/, async (route) => {
    recordRequest(route, state);
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON() as {
        title: string;
        description: string | null;
        deadline: string | null;
        assigneeId: string | null;
      };
      const task = makeTask(
        "99999999-9999-4999-8999-999999999999",
        body.title,
        {
          assignee: body.assigneeId
            ? state.members.find((member) => member.id === body.assigneeId) ?? null
            : null,
        },
      );
      task.description = body.description;
      task.deadline = body.deadline;
      state.tasks.push(task);
      await fulfillJson(route, task, 201);
      return;
    }
    await fulfillJson(route, null, 405, "Method not allowed");
  });

  await page.route(/\/api\/groups\/[^/]+\/tasks\/[^/]+\/subtasks$/, async (route) => {
    recordRequest(route, state);
    const taskId = route.request().url().match(/\/tasks\/([^/]+)\/subtasks$/)?.[1];
    const task = state.tasks.find((item) => item.id === taskId);
    if (!task) {
      await fulfillJson(route, null, 404, "Task not found");
      return;
    }
    const body = route.request().postDataJSON() as { title: string };
    const subtask = makeSubtask(
      body.title,
      `99999999-9999-4999-8999-${String(state.nextId++).padStart(12, "0")}`,
    );
    task.subtasks.push(subtask);
    await fulfillJson(route, subtask, 201);
  });

  await page.route(/\/api\/groups\/[^/]+\/tasks\/[^/]+$/, async (route) => {
    if (route.request().method() !== "DELETE") {
      await route.fallback();
      return;
    }
    recordRequest(route, state);
    const taskId = route.request().url().split("/").pop() ?? "";
    const taskIndex = state.tasks.findIndex((item) => item.id === taskId);
    if (taskIndex < 0) {
      await fulfillJson(route, null, 404, "Task not found");
      return;
    }
    state.tasks.splice(taskIndex, 1);
    await fulfillNoContent(route);
  });

  return state;
}

function taskCard(page: Page, title: string) {
  return page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
}

function groupTasksUrl(query = "") {
  return `/team/groups/${GROUP_ID}/tasks${query}`;
}

test("[AC-020-3][AC-020-5][AC-020-6][AC-020-9] Member and status filters combine and reset to page one", async ({
  page,
}) => {
  // Given
  const tasks = [
    makeTask(TASK_ID, "Host todo task", { assignee: hostMember }),
    makeTask(SECOND_TASK_ID, "Worker in-progress task", {
      status: "IN_PROGRESS",
      assignee: workerMember,
    }),
    makeTask("44444444-4444-4444-8444-000000000003", "Worker todo task", {
      assignee: workerMember,
    }),
    makeTask("44444444-4444-4444-8444-000000000004", "Unassigned in-progress task", {
      status: "IN_PROGRESS",
      assignee: null,
    }),
    ...Array.from({ length: 17 }, (_, index) =>
      makeTask(
        `44444444-4444-4444-8444-${String(index + 10).padStart(12, "0")}`,
        `Filler task ${index + 1}`,
      ),
    ),
  ];
  const state = await setupGroupPage(page, { tasks });

  // When
  await page.goto(groupTasksUrl());
  await expect(
    page.getByRole("navigation", { name: "Task pages" }),
  ).toContainText("Page 1 of 2 · 21 tasks");
  await page.getByRole("navigation", { name: "Task pages" })
    .getByRole("button", { name: "Next" })
    .click();
  await expect(
    page.getByRole("navigation", { name: "Task pages" }),
  ).toContainText("Page 2 of 2 · 21 tasks");

  // When
  await page.getByRole("button", { name: "Member: All members" }).click();
  const memberMenu = page.getByRole("group", { name: "Member" });
  await memberMenu.getByRole("button", { name: "@worker_one" }).click();
  await page.getByRole("button", { name: "Status: All statuses" }).click();
  await page.getByRole("group", { name: "Status" })
    .getByRole("button", { name: "In progress" })
    .click();

  // Then
  await expect(
    page.getByRole("heading", {
      name: "Worker in-progress task",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Task pages" }),
  ).toContainText("Page 1 of 1 · 1 tasks");
  expect(
    state.requests.some(
      ({ method, url }) =>
        method === "GET" &&
        url.pathname.endsWith(`/groups/${GROUP_ID}/tasks`) &&
        url.searchParams.get("assigneeId") === WORKER_ID &&
        url.searchParams.get("status") === "IN_PROGRESS" &&
        url.searchParams.get("page") === "1",
    ),
  ).toBe(true);
  await expect(
    page.getByRole("heading", { name: "Unassigned in-progress task" }),
  ).toHaveCount(0);

  // When
  await page.getByRole("button", { name: "Status: In progress" }).click();
  await page.getByRole("group", { name: "Status" })
    .getByRole("button", { name: "All statuses" })
    .click();
  await page.getByRole("button", { name: "Member: @worker_one" }).click();
  await page.getByRole("group", { name: "Member" })
    .getByRole("button", { name: "All members" })
    .click();

  // Then
  await expect(
    page.getByRole("navigation", { name: "Task pages" }),
  ).toContainText("Page 1 of 2 · 21 tasks");
  await expect(
    page.getByRole("heading", { name: "Host todo task", exact: true }),
  ).toBeVisible();
  expect(
    state.requests.some(
      ({ method, url }) =>
        method === "GET" &&
        url.pathname.endsWith(`/groups/${GROUP_ID}/tasks`) &&
        !url.searchParams.has("assigneeId") &&
        !url.searchParams.has("status") &&
        url.searchParams.get("page") === "1",
    ),
  ).toBe(true);
});

test("[AC-020-9] Task pagination moves forward and backward with the selected page data", async ({
  page,
}) => {
  // Given
  const tasks = Array.from({ length: 25 }, (_, index) =>
    makeTask(
      `44444444-4444-4444-8444-${String(index + 1).padStart(12, "0")}`,
      `Page task ${String(index + 1).padStart(2, "0")}`,
    ),
  );
  await setupGroupPage(page, { tasks });

  // When
  await page.goto(groupTasksUrl());

  // Then
  const pagination = page.getByRole("navigation", { name: "Task pages" });
  await expect(pagination).toContainText("Page 1 of 2 · 25 tasks");
  await expect(
    page.getByRole("heading", { name: "Page task 01", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Page task 21", exact: true }),
  ).toHaveCount(0);

  // When
  await pagination.getByRole("button", { name: "Next" }).click();

  // Then
  await expect(pagination).toContainText("Page 2 of 2 · 25 tasks");
  await expect(
    page.getByRole("heading", { name: "Page task 21", exact: true }),
  ).toBeVisible();

  // When
  await pagination.getByRole("button", { name: "Previous" }).click();

  // Then
  await expect(pagination).toContainText("Page 1 of 2 · 25 tasks");
  await expect(
    page.getByRole("heading", { name: "Page task 01", exact: true }),
  ).toBeVisible();
});

test("[AC-017-1][AC-017-2][AC-017-3][AC-017-4] Host creates a validated task and assigns a current member", async ({
  page,
}) => {
  // Given
  const state = await setupGroupPage(page, { tasks: [] });

  // When
  await page.goto(groupTasksUrl());
  await page.getByRole("button", { name: "New Task" }).click();
  const dialog = page.getByRole("dialog", { name: "Add New Task" });
  const title = dialog.getByLabel("Task Title");
  await title.fill("   ");

  // Then
  await expect(
    dialog.getByRole("button", { name: "Save Changes" }),
  ).toBeDisabled();
  expect(state.requests.some(({ method, url }) =>
    method === "POST" && url.pathname.endsWith(`/groups/${GROUP_ID}/tasks`),
  )).toBe(false);

  // When
  await title.fill("  Plan group demo  ");
  await dialog.getByLabel("Description").fill("  Prepare the checklist  ");
  await dialog.getByLabel("Assignee").selectOption(WORKER_ID);
  await dialog.getByRole("button", { name: "Save Changes" }).click();

  // Then
  await expect(
    page.getByRole("heading", { name: "Plan group demo", exact: true }),
  ).toBeVisible();
  const createRequest = state.requests.find(
    ({ method, url }) =>
      method === "POST" && url.pathname.endsWith(`/groups/${GROUP_ID}/tasks`),
  );
  expect(createRequest?.body).toEqual({
    title: "Plan group demo",
    description: "Prepare the checklist",
    deadline: null,
    assigneeId: WORKER_ID,
  });
  await expect(taskCard(page, "Plan group demo")).toContainText("@worker_one");
  await expect(taskCard(page, "Plan group demo").getByRole("combobox"))
    .toHaveValue("TODO");
});

test("[AC-018-1][AC-018-2][AC-018-5][AC-021-3][AC-019-1] Host edits, reassigns, changes status, unassigns, and deletes a task", async ({
  page,
}) => {
  // Given
  const state = await setupGroupPage(page, {
    tasks: [makeTask(TASK_ID, "Original task")],
  });

  // When
  await page.goto(groupTasksUrl());
  await taskCard(page, "Original task").getByRole("button", { name: "Edit" }).click();
  const editDialog = page.getByRole("dialog", { name: "Edit Task" });
  await editDialog.getByLabel("Task Title").fill("Updated task");
  await editDialog.getByLabel("Assignee").selectOption(WORKER_ID);
  await editDialog.getByRole("button", { name: "Save Changes" }).click();

  // Then
  await expect(
    page.getByRole("heading", { name: "Updated task", exact: true }),
  ).toBeVisible();
  await expect(taskCard(page, "Updated task")).toContainText("@worker_one");
  expect(
    state.requests.some(
      ({ method, url, body }) =>
        method === "PATCH" &&
        url.pathname.endsWith(`/groups/${GROUP_ID}/tasks/${TASK_ID}`) &&
        (body as Record<string, unknown>).assigneeId === WORKER_ID,
    ),
  ).toBe(true);

  // When
  await taskCard(page, "Updated task").getByRole("combobox").selectOption("DONE");

  // Then
  await expect(taskCard(page, "Updated task").getByRole("combobox"))
    .toHaveValue("DONE");

  // When
  await taskCard(page, "Updated task").getByRole("button", { name: "Edit" }).click();
  const unassignDialog = page.getByRole("dialog", { name: "Edit Task" });
  await unassignDialog.getByLabel("Assignee").selectOption("");
  await unassignDialog.getByRole("button", { name: "Save Changes" }).click();

  // Then
  await expect(taskCard(page, "Updated task")).toContainText("Unassigned");
  expect(
    state.requests.some(
      ({ method, url, body }) =>
        method === "PATCH" &&
        url.pathname.endsWith(`/groups/${GROUP_ID}/tasks/${TASK_ID}`) &&
        (body as Record<string, unknown>).assigneeId === null,
    ),
  ).toBe(true);

  // When
  page.once("dialog", (dialog) => dialog.accept());
  await taskCard(page, "Updated task").getByRole("button", { name: "Delete" }).click();

  // Then
  await expect(page.getByText("No tasks found.")).toBeVisible();
  expect(
    state.requests.filter(
      ({ method, url }) =>
        method === "DELETE" &&
        url.pathname.endsWith(`/groups/${GROUP_ID}/tasks/${TASK_ID}`),
    ),
  ).toHaveLength(1);
});

test("[AC-017-7][AC-018-4][AC-019-2][AC-021-2] Worker cannot create, edit, or delete tasks but can update status", async ({
  page,
}) => {
  // Given
  const state = await setupGroupPage(page, {
    role: "WORKER",
    tasks: [makeTask(TASK_ID, "Worker-visible task", { assignee: hostMember })],
  });

  // When
  await page.goto(groupTasksUrl());

  // Then: wait for the authenticated worker page before checking permissions.
  const card = taskCard(page, "Worker-visible task");
  await expect(card).toBeVisible();
  await expect(
    page.getByRole("button", { name: "New Task" }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Open AI Task Suggestion" }))
    .toHaveCount(0);
  await expect(card.getByRole("button", { name: "Edit" })).toHaveCount(0);
  await expect(card.getByRole("button", { name: "Delete" })).toHaveCount(0);
  await expect(card.getByRole("combobox")).toBeEnabled();

  // When
  await card.getByRole("combobox").selectOption("IN_PROGRESS");

  // Then
  await expect(card.getByRole("combobox")).toHaveValue("IN_PROGRESS");
  expect(
    state.requests.some(
      ({ method, url, body }) =>
        method === "PATCH" &&
        url.pathname.endsWith(`/groups/${GROUP_ID}/tasks/${TASK_ID}/status`) &&
        (body as Record<string, unknown>).status === "IN_PROGRESS",
    ),
  ).toBe(true);
});

test("[AC-022-1][AC-022-4][AC-022-8][AC-022-9] Members add, complete, rename, and validate subtasks", async ({
  page,
}) => {
  // Given
  const state = await setupGroupPage(page, {
    tasks: [
      makeTask(TASK_ID, "Subtask parent", {
        subtasks: [makeSubtask("Draft outline")],
      }),
    ],
  });

  // When
  await page.goto(groupTasksUrl());
  const card = taskCard(page, "Subtask parent");
  await card.getByRole("button", { name: "Expand subtasks for Subtask parent" })
    .click();
  const newSubtask = card.getByRole("textbox", { name: "New subtask" });
  await newSubtask.fill("   ");

  // Then
  await expect(card.getByRole("button", { name: "Add", exact: true }))
    .toBeDisabled();
  expect(
    state.requests.some(
      ({ method, url }) =>
        method === "POST" &&
        url.pathname.endsWith(`/groups/${GROUP_ID}/tasks/${TASK_ID}/subtasks`),
    ),
  ).toBe(false);

  // When
  await newSubtask.fill("Review acceptance criteria");
  await card.getByRole("button", { name: "Add", exact: true }).click();

  // Then
  await expect(card.getByText("Review acceptance criteria")).toBeVisible();
  const createSubtask = state.requests.find(
    ({ method, url }) =>
      method === "POST" &&
      url.pathname.endsWith(`/groups/${GROUP_ID}/tasks/${TASK_ID}/subtasks`),
  );
  expect(createSubtask?.body).toEqual({ title: "Review acceptance criteria" });

  // When
  const check = card.getByRole("checkbox", {
    name: "Complete Review acceptance criteria",
  });
  await expect(check).not.toBeChecked();
  await check.click();

  // Then
  await expect(check).toBeChecked();
  expect(
    state.requests.some(
      ({ method, url, body }) =>
        method === "PATCH" &&
        url.pathname.endsWith(
          `/groups/${GROUP_ID}/tasks/${TASK_ID}/subtasks/${state.tasks[0].subtasks[1]?.id}`,
        ) &&
        (body as Record<string, unknown>).status === "DONE",
    ),
  ).toBe(true);

  // When
  await card.getByRole("button", { name: "Edit Review acceptance criteria" })
    .click();
  const titleEditor = card.getByRole("textbox", { name: "Subtask title" });
  await titleEditor.fill("Review the final acceptance criteria");
  await card.getByRole("button", { name: "Confirm" }).click();

  // Then
  await expect(
    card.getByText("Review the final acceptance criteria"),
  ).toBeVisible();
  expect(
    state.requests.some(
      ({ method, url, body }) =>
        method === "PATCH" &&
        url.pathname.endsWith(
          `/groups/${GROUP_ID}/tasks/${TASK_ID}/subtasks/${state.tasks[0].subtasks[1]?.id}`,
        ) &&
        (body as Record<string, unknown>).title ===
          "Review the final acceptance criteria" &&
        (body as Record<string, unknown>).titleVersion === 1,
    ),
  ).toBe(true);

  // When
  await card.getByRole("button", {
    name: "Edit Review the final acceptance criteria",
  }).click();
  await card.getByRole("textbox", { name: "Subtask title" }).fill("  ");

  // Then
  await expect(card.getByRole("button", { name: "Confirm" })).toBeDisabled();
});

test("[AC-022-5] Conflict keeps local text and Use latest title saves the current version", async ({
  page,
}) => {
  // Given
  let conflictReturned = false;
  const state = await setupGroupPage(page, {
    tasks: [
      makeTask(TASK_ID, "Conflict parent", {
        subtasks: [makeSubtask("Initial title")],
      }),
    ],
    onSubtaskPatch: async ({ route, state: current, task, subtaskId, body }) => {
      if (conflictReturned || typeof body.title !== "string") return false;
      conflictReturned = true;
      const subtask = task.subtasks.find((item) => item.id === subtaskId)!;
      subtask.title = "Latest server title";
      subtask.titleVersion = 2;
      await fulfillJson(route, null, 409, "Title conflict");
      return true;
    },
  });

  // When
  await page.goto(groupTasksUrl());
  const card = taskCard(page, "Conflict parent");
  await card.getByRole("button", { name: "Expand subtasks for Conflict parent" })
    .click();
  await card.getByRole("button", { name: "Edit Initial title" }).click();
  const editor = card.getByRole("textbox", { name: "Subtask title" });
  await editor.fill("My local title");
  await card.getByRole("button", { name: "Confirm" }).click();

  // Then
  const conflict = card.getByRole("alert");
  await expect(conflict).toContainText("The title changed while you were editing");
  await expect(conflict).toContainText("Latest server title");
  await expect(editor).toHaveValue("My local title");

  // When
  await conflict.getByRole("button", { name: "Use latest title" }).click();

  // Then
  await expect(editor).toHaveValue("Latest server title");
  await card.getByRole("button", { name: "Confirm" }).click();
  await expect(card.getByText("Latest server title")).toBeVisible();
  const saved = state.requests.filter(
    ({ method, url }) =>
      method === "PATCH" &&
      url.pathname.endsWith(`/groups/${GROUP_ID}/tasks/${TASK_ID}/subtasks/${SUBTASK_ID}`),
  ).at(-1);
  expect(saved?.body).toEqual({
    title: "Latest server title",
    titleVersion: 2,
  });
});

test("[AC-022-5] Conflict Save mine sends the latest titleVersion", async ({
  page,
}) => {
  // Given
  let conflictReturned = false;
  const state = await setupGroupPage(page, {
    tasks: [
      makeTask(TASK_ID, "Save mine parent", {
        subtasks: [makeSubtask("Original title")],
      }),
    ],
    onSubtaskPatch: async ({ route, task, subtaskId, body }) => {
      if (conflictReturned || typeof body.title !== "string") return false;
      conflictReturned = true;
      const subtask = task.subtasks.find((item) => item.id === subtaskId)!;
      subtask.title = "Another member title";
      subtask.titleVersion = 4;
      await fulfillJson(route, null, 409, "Title conflict");
      return true;
    },
  });

  // When
  await page.goto(groupTasksUrl());
  const card = taskCard(page, "Save mine parent");
  await card.getByRole("button", { name: "Expand subtasks for Save mine parent" })
    .click();
  await card.getByRole("button", { name: "Edit Original title" }).click();
  const editor = card.getByRole("textbox", { name: "Subtask title" });
  await editor.fill("My preferred title");
  await card.getByRole("button", { name: "Confirm" }).click();
  const conflict = card.getByRole("alert");
  await expect(conflict).toContainText("Another member title");

  // Then
  await expect(editor).toHaveValue("My preferred title");

  // When
  await conflict.getByRole("button", { name: "Save mine" }).click();

  // Then
  await expect(card.getByText("My preferred title")).toBeVisible();
  const saved = state.requests.filter(
    ({ method, url }) =>
      method === "PATCH" &&
      url.pathname.endsWith(`/groups/${GROUP_ID}/tasks/${TASK_ID}/subtasks/${SUBTASK_ID}`),
  ).at(-1);
  expect(saved?.body).toEqual({
    title: "My preferred title",
    titleVersion: 4,
  });
});

test("[AC-022-5] A subtask deleted while editing disappears and shows the semantic toast", async ({
  page,
}) => {
  // Given
  const state = await setupGroupPage(page, {
    tasks: [
      makeTask(TASK_ID, "Deleted while editing parent", {
        subtasks: [makeSubtask("Concurrent subtask")],
      }),
    ],
    onSubtaskPatch: async ({ route, task, subtaskId }) => {
      task.subtasks = task.subtasks.filter((item) => item.id !== subtaskId);
      await fulfillJson(route, null, 404, "Subtask not found");
      return true;
    },
  });

  // When
  await page.goto(groupTasksUrl());
  const card = taskCard(page, "Deleted while editing parent");
  await card.getByRole("button", {
    name: "Expand subtasks for Deleted while editing parent",
  }).click();
  await card.getByRole("button", { name: "Edit Concurrent subtask" }).click();
  await card.getByRole("textbox", { name: "Subtask title" }).fill("My edit");
  await card.getByRole("button", { name: "Confirm" }).click();

  // Then
  await expect(
    page.getByRole("status").filter({
      hasText: "This subtask was deleted by another team member.",
    }),
  ).toBeVisible();
  await expect(card.getByText("Concurrent subtask")).toHaveCount(0);
  expect(
    state.requests.some(
      ({ method, url }) =>
        method === "PATCH" &&
        url.pathname.endsWith(`/groups/${GROUP_ID}/tasks/${TASK_ID}/subtasks/${SUBTASK_ID}`),
    ),
  ).toBe(true);
});

test("[AC-022-6] Cancel, Escape, and outside click dismiss inline delete confirmation without DELETE", async ({
  page,
}) => {
  // Given
  const state = await setupGroupPage(page, {
    tasks: [
      makeTask(TASK_ID, "Delete confirmation parent", {
        subtasks: [makeSubtask("Confirm before delete")],
      }),
    ],
  });

  // When
  await page.goto(groupTasksUrl());
  const card = taskCard(page, "Delete confirmation parent");
  await card.getByRole("button", {
    name: "Expand subtasks for Delete confirmation parent",
  }).click();
  await card.getByRole("button", { name: "Delete Confirm before delete" }).click();
  let confirmation = card.getByRole("group", {
    name: "Delete “Confirm before delete”?",
  });

  // Then
  await expect(confirmation).toBeVisible();
  await expect(confirmation.getByText("Delete “Confirm before delete”?"))
    .toBeVisible();
  await expect(
    state.requests.filter(({ method }) => method === "DELETE"),
  ).toHaveLength(0);

  // When
  await confirmation.getByRole("button", { name: "Cancel" }).click();
  await card.getByRole("button", { name: "Delete Confirm before delete" }).click();
  await page.keyboard.press("Escape");

  // Then
  await expect(
    card.getByRole("group", { name: "Delete “Confirm before delete”?" }),
  ).toHaveCount(0);
  await expect(
    state.requests.filter(({ method }) => method === "DELETE"),
  ).toHaveLength(0);

  // When
  await card.getByRole("button", { name: "Delete Confirm before delete" }).click();
  confirmation = card.getByRole("group", {
    name: "Delete “Confirm before delete”?",
  });
  await page.getByRole("heading", { name: "Team Tasks" }).click();

  // Then
  await expect(confirmation).toHaveCount(0);
  await expect(
    state.requests.filter(({ method }) => method === "DELETE"),
  ).toHaveLength(0);
});

test("[AC-022-6] Confirmed subtask deletion sends one request and locks the action while pending", async ({
  page,
}) => {
  // Given
  let signalDeleteStarted!: () => void;
  let releaseDelete!: () => void;
  const deleteStarted = new Promise<void>((resolve) => {
    signalDeleteStarted = resolve;
  });
  const deleteGate = new Promise<void>((resolve) => {
    releaseDelete = resolve;
  });
  const state = await setupGroupPage(page, {
    tasks: [
      makeTask(TASK_ID, "Confirmed delete parent", {
        subtasks: [makeSubtask("Delete this subtask")],
      }),
    ],
    onSubtaskDelete: async ({ route, state: current, task, subtaskId }) => {
      signalDeleteStarted();
      await deleteGate;
      task.subtasks = task.subtasks.filter((item) => item.id !== subtaskId);
      await fulfillNoContent(route);
      return true;
    },
  });

  // When
  await page.goto(groupTasksUrl());
  const card = taskCard(page, "Confirmed delete parent");
  await card.getByRole("button", {
    name: "Expand subtasks for Confirmed delete parent",
  }).click();
  await card.getByRole("button", { name: "Delete Delete this subtask" }).click();
  const confirmation = card.getByRole("group", {
    name: "Delete “Delete this subtask”?",
  });
  await confirmation.getByRole("button", { name: "Delete" }).click();
  await deleteStarted;

  // Then
  await expect(
    confirmation.getByRole("button", { name: "Delete" }),
  ).toBeDisabled();
  expect(
    state.requests.filter(
      ({ method, url }) =>
        method === "DELETE" &&
        url.pathname.endsWith(
          `/groups/${GROUP_ID}/tasks/${TASK_ID}/subtasks/${SUBTASK_ID}`,
        ),
    ),
  ).toHaveLength(1);

  // When
  releaseDelete();

  // Then
  await expect(card.getByText("Delete this subtask")).toHaveCount(0);
  expect(
    state.requests.filter(
      ({ method, url }) =>
        method === "DELETE" &&
        url.pathname.endsWith(
          `/groups/${GROUP_ID}/tasks/${TASK_ID}/subtasks/${SUBTASK_ID}`,
        ),
    ),
  ).toHaveLength(1);
});

test("[AC-022-6] If another member deletes before confirmation, remove the row and show the semantic toast", async ({
  page,
}) => {
  // Given
  await setupGroupPage(page, {
    tasks: [
      makeTask(TASK_ID, "Delete race parent", {
        subtasks: [makeSubtask("Racing subtask")],
      }),
    ],
    onSubtaskDelete: async ({ route, task, subtaskId }) => {
      task.subtasks = task.subtasks.filter((item) => item.id !== subtaskId);
      await fulfillJson(route, null, 404, "Subtask not found");
      return true;
    },
  });

  // When
  await page.goto(groupTasksUrl());
  const card = taskCard(page, "Delete race parent");
  await card.getByRole("button", {
    name: "Expand subtasks for Delete race parent",
  }).click();
  await card.getByRole("button", { name: "Delete Racing subtask" }).click();
  await card.getByRole("group", { name: "Delete “Racing subtask”?" })
    .getByRole("button", { name: "Delete" })
    .click();

  // Then
  await expect(card.getByText("Racing subtask")).toHaveCount(0);
  await expect(
    page.getByRole("status").filter({
      hasText: "This subtask was deleted by another team member.",
    }),
  ).toBeVisible();
});

test("[AC-023-1][AC-023-4][AC-023-5] Chat blocks blank messages and sends trimmed content once with the author", async ({
  page,
}) => {
  // Given
  const state = await setupGroupPage(page, {
    tasks: [makeTask(TASK_ID, "Chat task")],
  });

  // When
  await page.goto(groupTasksUrl(`?task=${TASK_ID}`));
  const log = page.getByRole("log", { name: "Messages for Chat task" });
  await expect(log).toContainText("No messages yet. Start the conversation.");
  const messageInput = page.getByRole("textbox", { name: "Message" });
  const sendButton = page.getByRole("button", { name: "Send" });
  await messageInput.fill("   ");

  // Then
  await expect(sendButton).toBeDisabled();
  expect(
    state.requests.some(
      ({ method, url }) =>
        method === "POST" &&
        url.pathname.endsWith(`/groups/${GROUP_ID}/tasks/${TASK_ID}/comments`),
    ),
  ).toBe(false);

  // When
  await messageInput.fill("  We should split the demo checklist.  ");
  await sendButton.click();

  // Then
  await expect(log.getByText("We should split the demo checklist.")).toHaveCount(1);
  await expect(log.getByText("@host_user")).toBeVisible();
  const commentRequest = state.requests.find(
    ({ method, url }) =>
      method === "POST" &&
      url.pathname.endsWith(`/groups/${GROUP_ID}/tasks/${TASK_ID}/comments`),
  );
  expect(commentRequest?.body).toEqual({
    content: "We should split the demo checklist.",
  });
  await expect(messageInput).toHaveValue("");
});

test("[AC-023-6][AC-023-7] A comment.created SSE event refreshes the open chat with another member's message", async ({
  page,
}) => {
  // Given
  let releaseStream!: () => void;
  const streamGate = new Promise<void>((resolve) => {
    releaseStream = resolve;
  });
  let streamSent = false;
  let state!: GroupMockState;
  state = await setupGroupPage(page, {
    tasks: [makeTask(TASK_ID, "Live chat task")],
    eventStream: async (route, currentState) => {
      if (!streamSent) {
        await streamGate;
        streamSent = true;
        currentState.comments.push(
          makeComment(
            "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            "Remote teammate update",
            workerMember,
          ),
        );
        await route.fulfill({
          status: 200,
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
          },
          body:
            `event: comment.created\n` +
            `data: ${JSON.stringify({ groupId: GROUP_ID, taskId: TASK_ID })}\n\n`,
        });
        return;
      }
      await route.fulfill({
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
        body: ": reconnected\n\n",
      });
    },
  });

  // When
  await page.goto(groupTasksUrl(`?task=${TASK_ID}`));
  const log = page.getByRole("log", { name: "Messages for Live chat task" });

  // Then
  await expect(log).toContainText("No messages yet. Start the conversation.");
  expect(state.comments).toHaveLength(0);

  // When
  releaseStream();

  // Then
  await expect(log.getByText("Remote teammate update")).toBeVisible();
  await expect(log.getByText("@worker_one")).toBeVisible();
  expect(state.comments).toHaveLength(1);
});

test("[AC-020-21] task.changed SSE refreshes the current group task list", async ({
  page,
}) => {
  // Given
  let releaseStream!: () => void;
  const streamGate = new Promise<void>((resolve) => {
    releaseStream = resolve;
  });
  let streamSent = false;
  let state!: GroupMockState;
  state = await setupGroupPage(page, {
    tasks: [makeTask(TASK_ID, "Before live update")],
    eventStream: async (route, currentState) => {
      if (!streamSent) {
        await streamGate;
        streamSent = true;
        currentState.tasks[0].title = "After live update";
        await route.fulfill({
          status: 200,
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
          },
          body:
            `event: task.changed\n` +
            `data: ${JSON.stringify({ groupId: GROUP_ID, taskId: TASK_ID })}\n\n`,
        });
        return;
      }
      await route.fulfill({
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
        body: ": reconnected\n\n",
      });
    },
  });

  // When
  await page.goto(groupTasksUrl());

  // Then
  await expect(
    page.getByRole("heading", { name: "Before live update", exact: true }),
  ).toBeVisible();
  expect(state.tasks[0].title).toBe("Before live update");

  // When
  releaseStream();

  // Then
  await expect(
    page.getByRole("heading", { name: "After live update", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Before live update", exact: true }),
  ).toHaveCount(0);
});
