import { expect, test, type Page, type Route } from "@playwright/test";

const GROUP_ID = "22222222-2222-4222-8222-222222222222";
const HOST_ID = "11111111-1111-4111-8111-111111111111";
const WORKER_ID = "33333333-3333-4333-8333-333333333333";
const TASK_ID = "44444444-4444-4444-8444-444444444444";
const SUBTASK_ID = "88888888-8888-4888-8888-888888888888";
const INVITATION_TOKEN = "a".repeat(64);
const THEME_KEY = `pulseflow:theme:${HOST_ID}`;
const TASKS_URL = `/team/groups/${GROUP_ID}/tasks`;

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

type RequestRecord = {
  method: string;
  url: URL;
  body: unknown;
};

type GroupState = {
  role: "HOST" | "WORKER";
  members: Member[];
  tasks: Task[];
  comments: Comment[];
  requests: RequestRecord[];
  nextId: number;
};

type GroupOptions = {
  role?: GroupState["role"];
  tasks?: Task[];
  comments?: Comment[];
  eventStream?: (route: Route, state: GroupState) => Promise<void>;
  onSubtaskPatch?: (context: {
    state: GroupState;
    task: Task;
    subtask: Subtask;
    body: Record<string, unknown>;
  }) => { status: number; message: string; latestTitle?: string } | undefined;
  onSubtaskDelete?: (context: {
    state: GroupState;
    task: Task;
    subtask: Subtask;
  }) => { status: number; message: string } | undefined;
};

type ConfirmTask = {
  title: string;
  description?: string | null;
  deadline?: string | null;
  assigneeId?: string | null;
  subtasks: { title: string }[];
};

type AiState = {
  textRequests: { text: string }[];
  fileRequests: { contentType: string | null; postData: string | null }[];
  confirmRequests: ConfirmTask[][];
};

type AccountState = {
  user: {
    id: string;
    email: string;
    displayName: string;
    avatarUrl: string | null;
    username: string;
    createdAt: string;
    personalView: string;
  };
  availabilityRequests: string[];
  usernameChanges: { username: string }[];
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

const signedInUser = {
  id: HOST_ID,
  email: "host@example.test",
  displayName: "Host User",
  avatarUrl: null,
  username: "host_user",
  createdAt: "2026-01-01T00:00:00.000Z",
  personalView: "IMPORTANCE",
};

const draftTasks = [
  {
    title: "Draft release task",
    description: "Initial draft notes",
    deadline: null,
    subtasks: [{ title: "Review checklist" }, { title: "Notify team" }],
  },
];

function makeTask(
  id: string,
  title: string,
  options: {
    status?: Task["status"];
    assignee?: Member | null;
    subtasks?: Subtask[];
  } = {},
): Task {
  return {
    id,
    groupId: GROUP_ID,
    title,
    description: null,
    status: options.status ?? "TODO",
    deadline: null,
    isOverdue: false,
    assignee: options.assignee === undefined ? hostMember : options.assignee,
    subtasks: options.subtasks ?? [],
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };
}

function envelope(data: unknown, status = 200, message = "Success") {
  return { status, message, data };
}

async function fulfillJson(
  route: Route,
  data: unknown,
  status = 200,
  message = "Success",
  headers: Record<string, string> = {},
) {
  await route.fulfill({
    status,
    contentType: "application/json",
    headers,
    body: JSON.stringify(envelope(data, status, message)),
  });
}

async function fulfillNoContent(route: Route) {
  await route.fulfill({ status: 204 });
}

function recordRequest(route: Route, state: GroupState) {
  const request = route.request();
  const bodyText = request.postData();
  state.requests.push({
    method: request.method(),
    url: new URL(request.url()),
    body: bodyText ? request.postDataJSON() : null,
  });
}

async function installShell(page: Page) {
  await page.route("**/api/auth/me", (route) =>
    fulfillJson(route, { user: signedInUser }),
  );
  await page.route("**/api/tasks", (route) => fulfillJson(route, []));
}

async function setupGroupBackend(
  page: Page,
  options: GroupOptions = {},
): Promise<GroupState> {
  const state: GroupState = {
    role: options.role ?? "HOST",
    members: [hostMember, workerMember],
    tasks: options.tasks ?? [makeTask(TASK_ID, "Initial task")],
    comments: options.comments ?? [],
    requests: [],
    nextId: 1,
  };
  await installShell(page);

  await page.route("**/api/groups", async (route) => {
    recordRequest(route, state);
    await fulfillJson(route, [
      {
        id: GROUP_ID,
        name: "Integration Group",
        description: "Group API integration fixture",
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

  await page.route(
    new RegExp(`/api/groups/${GROUP_ID}/members$`),
    async (route) => {
      recordRequest(route, state);
      await fulfillJson(route, state.members);
    },
  );

  await page.route(
    new RegExp(`/api/groups/${GROUP_ID}/events$`),
    async (route) => {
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
    },
  );

  await page.route(
    new RegExp(`/api/groups/${GROUP_ID}/tasks/[^/]+/comments$`),
    async (route) => {
      recordRequest(route, state);
      const taskId = route.request().url().match(/\/tasks\/([^/]+)\/comments$/)?.[1] ?? "";
      if (route.request().method() === "POST") {
        const input = route.request().postDataJSON() as { content: string };
        const comment: Comment = {
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          taskId,
          content: input.content,
          createdAt: "2026-12-30T10:15:00.000Z",
          author: hostMember,
        };
        state.comments.push(comment);
        await fulfillJson(route, comment, 201);
        return;
      }
      await fulfillJson(
        route,
        state.comments.filter((comment) => comment.taskId === taskId),
      );
    },
  );

  await page.route(
    new RegExp(`/api/groups/${GROUP_ID}/tasks/[^/]+/subtasks/[^/]+$`),
    async (route) => {
      recordRequest(route, state);
      const taskId = route.request().url().match(/\/tasks\/([^/]+)\/subtasks\//)?.[1] ?? "";
      const subtaskId = route.request().url().split("/").pop() ?? "";
      const task = state.tasks.find((item) => item.id === taskId);
      const subtask = task?.subtasks.find((item) => item.id === subtaskId);
      if (!task || !subtask) {
        await fulfillJson(route, null, 404, "Subtask not found");
        return;
      }
      if (route.request().method() === "DELETE") {
        const custom = options.onSubtaskDelete?.({ state, task, subtask });
        if (custom) {
          if (custom.status === 404) {
            task.subtasks = task.subtasks.filter((item) => item.id !== subtaskId);
          }
          await fulfillJson(route, null, custom.status, custom.message);
          return;
        }
        task.subtasks = task.subtasks.filter((item) => item.id !== subtaskId);
        await fulfillNoContent(route);
        return;
      }

      const body = route.request().postDataJSON() as Record<string, unknown>;
      const custom = options.onSubtaskPatch?.({ state, task, subtask, body });
      if (custom) {
        if (custom.latestTitle !== undefined) {
          subtask.title = custom.latestTitle;
          subtask.titleVersion += 1;
        }
        await fulfillJson(route, null, custom.status, custom.message);
        return;
      }
      if (typeof body.title === "string") {
        subtask.title = body.title;
        subtask.titleVersion += 1;
      }
      if (typeof body.status === "string") {
        subtask.status = body.status as Subtask["status"];
      }
      await fulfillJson(route, subtask);
    },
  );

  await page.route(
    new RegExp(`/api/groups/${GROUP_ID}/tasks/[^/]+/subtasks$`),
    async (route) => {
      recordRequest(route, state);
      const taskId = route.request().url().split("/").slice(-2)[0];
      const task = state.tasks.find((item) => item.id === taskId);
      if (!task) {
        await fulfillJson(route, null, 404, "Task not found");
        return;
      }
      const input = route.request().postDataJSON() as { title: string };
      const subtask: Subtask = {
        id: `99999999-9999-4999-8999-${String(state.nextId++).padStart(12, "0")}`,
        title: input.title,
        titleVersion: 1,
        status: "TODO",
      };
      task.subtasks.push(subtask);
      await fulfillJson(route, subtask, 201);
    },
  );

  await page.route(
    new RegExp(`/api/groups/${GROUP_ID}/tasks/[^/]+/status$`),
    async (route) => {
      recordRequest(route, state);
      const taskId = route.request().url().match(/\/tasks\/([^/]+)\/status$/)?.[1] ?? "";
      const task = state.tasks.find((item) => item.id === taskId);
      if (!task) {
        await fulfillJson(route, null, 404, "Task not found");
        return;
      }
      const input = route.request().postDataJSON() as { status: Task["status"] };
      task.status = input.status;
      await fulfillJson(route, task);
    },
  );

  await page.route(
    new RegExp(`/api/groups/${GROUP_ID}/tasks/[^/]+$`),
    async (route) => {
      recordRequest(route, state);
      const taskId = route.request().url().split("/").pop() ?? "";
      const index = state.tasks.findIndex((item) => item.id === taskId);
      if (index < 0) {
        await fulfillJson(route, null, 404, "Task not found");
        return;
      }
      const task = state.tasks[index];
      if (route.request().method() === "GET") {
        await fulfillJson(route, task);
      } else if (route.request().method() === "DELETE") {
        state.tasks.splice(index, 1);
        await fulfillNoContent(route);
      } else {
        const input = route.request().postDataJSON() as Record<string, unknown>;
        if (typeof input.title === "string") task.title = input.title;
        if (typeof input.description === "string" || input.description === null) {
          task.description = input.description as string | null;
        }
        if (typeof input.deadline === "string" || input.deadline === null) {
          task.deadline = input.deadline as string | null;
        }
        if ("assigneeId" in input) {
          task.assignee =
            typeof input.assigneeId === "string"
              ? state.members.find((member) => member.id === input.assigneeId) ?? null
              : null;
        }
        await fulfillJson(route, task);
      }
    },
  );

  await page.route(
    new RegExp(`/api/groups/${GROUP_ID}/tasks(?:\\?.*)?$`),
    async (route) => {
      recordRequest(route, state);
      if (route.request().method() === "POST") {
        const input = route.request().postDataJSON() as {
          title: string;
          description: string | null;
          deadline: string | null;
          assigneeId: string | null;
        };
        const task = makeTask(
          "77777777-7777-4777-8777-777777777777",
          input.title,
          {
            assignee: input.assigneeId
              ? state.members.find((member) => member.id === input.assigneeId) ?? null
              : null,
          },
        );
        task.description = input.description;
        task.deadline = input.deadline;
        state.tasks.push(task);
        await fulfillJson(route, task, 201);
        return;
      }

      const url = new URL(route.request().url());
      const pageNumber = Number(url.searchParams.get("page") ?? "1");
      const limit = Number(url.searchParams.get("limit") ?? "20");
      const status = url.searchParams.get("status");
      const assigneeId = url.searchParams.get("assigneeId");
      let tasks = state.tasks;
      if (status) tasks = tasks.filter((task) => task.status === status);
      if (assigneeId === "unassigned") {
        tasks = tasks.filter((task) => task.assignee === null);
      } else if (assigneeId) {
        tasks = tasks.filter((task) => task.assignee?.id === assigneeId);
      }
      const offset = (pageNumber - 1) * limit;
      await fulfillJson(route, {
        items: tasks.slice(offset, offset + limit),
        pagination: { page: pageNumber, limit, total: tasks.length },
      });
    },
  );
  return state;
}

async function installAiRoutes(
  page: Page,
  group: GroupState,
  options: {
    draftStatus?: number;
    draftMessage?: string;
    draftHeaders?: Record<string, string>;
  } = {},
): Promise<AiState> {
  const state: AiState = {
    textRequests: [],
    fileRequests: [],
    confirmRequests: [],
  };
  const draftStatus = options.draftStatus ?? 200;
  const draftHeaders = options.draftHeaders ?? {};

  await page.route(
    new RegExp(`/api/groups/${GROUP_ID}/ai/draft/text$`),
    async (route) => {
      state.textRequests.push(
        route.request().postDataJSON() as { text: string },
      );
      await fulfillJson(
        route,
        draftStatus === 200 ? { tasks: draftTasks } : null,
        draftStatus,
        options.draftMessage ?? "AI service is unavailable.",
        draftHeaders,
      );
    },
  );
  await page.route(
    new RegExp(`/api/groups/${GROUP_ID}/ai/draft/file$`),
    async (route) => {
      state.fileRequests.push({
        contentType: await route.request().headerValue("content-type"),
        postData: route.request().postData(),
      });
      await fulfillJson(
        route,
        draftStatus === 200 ? { tasks: draftTasks } : null,
        draftStatus,
        options.draftMessage ?? "AI service is unavailable.",
        draftHeaders,
      );
    },
  );
  await page.route(
    new RegExp(`/api/groups/${GROUP_ID}/ai/confirm$`),
    async (route) => {
      const input = route.request().postDataJSON() as { tasks: ConfirmTask[] };
      state.confirmRequests.push(input.tasks);
      const start = group.tasks.length;
      group.tasks.push(
        ...input.tasks.map((task, index) => {
          const created = makeTask(
            `66666666-6666-4666-8666-${String(start + index + 1).padStart(12, "0")}`,
            task.title,
            {
              assignee: task.assigneeId
                ? group.members.find((member) => member.id === task.assigneeId) ?? null
                : null,
              subtasks: task.subtasks.map((subtask, subtaskIndex) => ({
                id: `55555555-5555-4555-8555-${String(subtaskIndex + 1).padStart(12, "0")}`,
                title: subtask.title,
                titleVersion: 1,
                status: "TODO" as const,
              })),
            },
          );
          created.description = task.description ?? null;
          created.deadline = task.deadline ?? null;
          return created;
        }),
      );
      await fulfillJson(route, { createdCount: input.tasks.length });
    },
  );
  return state;
}

async function setupAccountBackend(
  page: Page,
  options: {
    isAvailable?: (username: string) => boolean;
    changeStatus?: number;
    changeMessage?: string;
  } = {},
): Promise<AccountState> {
  const state: AccountState = {
    user: { ...signedInUser },
    availabilityRequests: [],
    usernameChanges: [],
  };
  await installShell(page);
  await page.route("**/api/auth/me", (route) =>
    fulfillJson(route, { user: state.user }),
  );
  await page.route(
    "**/api/users/username-availability?**",
    async (route) => {
      const username =
        new URL(route.request().url()).searchParams.get("username") ?? "";
      state.availabilityRequests.push(username);
      await fulfillJson(route, {
        username,
        available: options.isAvailable?.(username) ?? true,
      });
    },
  );
  await page.route("**/api/users/me/username/change", async (route) => {
    const body = route.request().postDataJSON() as { username: string };
    state.usernameChanges.push(body);
    if (options.changeStatus && options.changeStatus !== 200) {
      await fulfillJson(
        route,
        null,
        options.changeStatus,
        options.changeMessage ?? "Could not change username.",
      );
      return;
    }
    state.user = { ...state.user, username: body.username };
    await fulfillJson(route, { user: state.user });
  });
  return state;
}

test("[AC-020-3][AC-020-5][AC-020-9][Integration] combined member/status filters and Previous/Next send exact page queries", async ({
  page,
}) => {
  // Given
  const tasks = Array.from({ length: 21 }, (_, index) =>
    makeTask(
      `44444444-4444-4444-8444-${String(index + 1).padStart(12, "0")}`,
      `Filtered task ${String(index + 1).padStart(2, "0")}`,
      { assignee: workerMember, status: "IN_PROGRESS" },
    ),
  );
  const state = await setupGroupBackend(page, { tasks });

  // When
  await page.goto(TASKS_URL);
  const pagination = page.getByRole("navigation", { name: "Task pages" });
  await expect(pagination).toContainText("Page 1 of 2 · 21 tasks");
  await pagination.getByRole("button", { name: "Next" }).click();

  // Then
  await expect(pagination).toContainText("Page 2 of 2 · 21 tasks");
  await expect(
    page.getByRole("heading", { name: "Filtered task 21" }),
  ).toBeVisible();
  expect(
    state.requests.some(
      (request) =>
        request.url.pathname.endsWith("/tasks") &&
        request.url.searchParams.get("page") === "2",
    ),
  ).toBe(true);

  // When
  await pagination.getByRole("button", { name: "Previous" }).click();
  await page.getByRole("button", { name: /Member:/ }).click();
  await page
    .getByRole("group", { name: "Member" })
    .getByRole("button", { name: "@worker_one" })
    .click();
  await page.getByRole("button", { name: /Status:/ }).click();
  await page
    .getByRole("group", { name: "Status" })
    .getByRole("button", { name: "In progress" })
    .click();

  // Then
  await expect(pagination).toContainText("Page 1 of 2 · 21 tasks");
  await expect(
    page.getByRole("heading", { name: "Filtered task 01" }),
  ).toBeVisible();
  const combinedQuery = state.requests.find(
    (request) =>
      request.url.pathname.endsWith("/tasks") &&
      request.url.searchParams.get("assigneeId") === WORKER_ID &&
      request.url.searchParams.get("status") === "IN_PROGRESS",
  );
  expect(combinedQuery?.url.searchParams.get("page")).toBe("1");
  expect(combinedQuery?.url.searchParams.get("limit")).toBe("20");
});

test("[AC-017-1][AC-018-1][AC-018-2][AC-019-1][AC-022-1][Integration] task and subtask actions use service payloads and refresh page state", async ({
  page,
}) => {
  // Given
  const state = await setupGroupBackend(page, { tasks: [] });

  // When
  await page.goto(TASKS_URL);
  await page.getByRole("button", { name: "New Task" }).click();
  const createDialog = page.getByRole("dialog", { name: "Add New Task" });
  await createDialog.getByLabel("Task Title").fill("Integration release");
  await createDialog.getByLabel("Description").fill("Release checklist");
  await createDialog.getByLabel("Assignee").selectOption(WORKER_ID);
  await createDialog.getByRole("button", { name: "Save Changes" }).click();

  // Then
  const taskHeading = page.getByRole("heading", {
    name: "Integration release",
  });
  await expect(taskHeading).toBeVisible();
  const createRequest = state.requests.find(
    (request) =>
      request.method === "POST" &&
      request.url.pathname === `/api/groups/${GROUP_ID}/tasks`,
  );
  expect(createRequest?.body).toEqual({
    title: "Integration release",
    description: "Release checklist",
    deadline: null,
    assigneeId: WORKER_ID,
  });
  const taskId = state.tasks[0].id;
  const card = taskHeading.locator("xpath=ancestor::article");

  // When
  await card
    .getByRole("button", {
      name: "Expand subtasks for Integration release",
    })
    .click();
  await card.getByRole("textbox", { name: "New subtask" }).fill("Verify rollout");
  await card.getByRole("button", { name: "Add", exact: true }).click();

  // Then
  await expect(card.getByText("Verify rollout", { exact: true })).toBeVisible();
  const createSubtask = state.requests.find(
    (request) =>
      request.method === "POST" &&
      request.url.pathname.endsWith(`/tasks/${taskId}/subtasks`),
  );
  expect(createSubtask?.body).toEqual({ title: "Verify rollout" });
  const subtaskId = state.tasks[0].subtasks[0].id;

  // When
  await card.getByRole("checkbox", { name: "Complete Verify rollout" }).click();
  await expect(
    card.getByRole("checkbox", { name: "Complete Verify rollout" }),
  ).toBeChecked();
  await card
    .getByRole("button", { name: "Edit Verify rollout" })
    .click();
  await card.getByRole("textbox", { name: "Subtask title" }).fill("Confirm rollout");
  await card.getByRole("button", { name: "Confirm" }).click();

  // Then
  const subtaskUpdates = state.requests.filter(
    (request) =>
      request.method === "PATCH" &&
      request.url.pathname.endsWith(`/tasks/${taskId}/subtasks/${subtaskId}`),
  );
  expect(subtaskUpdates.map((request) => request.body)).toEqual([
    { status: "DONE" },
    { title: "Confirm rollout", titleVersion: 1 },
  ]);
  await expect(card.getByText("Confirm rollout", { exact: true })).toBeVisible();

  // When
  await card.getByRole("button", { name: "Edit", exact: true }).click();
  const editDialog = page.getByRole("dialog", { name: "Edit Task" });
  await editDialog.getByLabel("Task Title").fill("Edited integration release");
  await editDialog.getByRole("button", { name: "Save Changes" }).click();
  await card.getByRole("combobox").selectOption("DONE");

  // Then
  await expect(
    page.getByRole("heading", { name: "Edited integration release" }),
  ).toBeVisible();
  expect(
    state.requests.some(
      (request) =>
        request.method === "PATCH" &&
        request.url.pathname === `/api/groups/${GROUP_ID}/tasks/${taskId}` &&
        (request.body as { title?: string }).title ===
          "Edited integration release",
    ),
  ).toBe(true);
  expect(
    state.requests.some(
      (request) =>
        request.method === "PATCH" &&
        request.url.pathname.endsWith(`/tasks/${taskId}/status`) &&
        (request.body as { status?: string }).status === "DONE",
    ),
  ).toBe(true);

  // When
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Edited integration release" }) })
    .getByRole("button", { name: "Delete", exact: true })
    .click();

  // Then
  await expect(
    page.getByRole("heading", { name: "Edited integration release" }),
  ).toHaveCount(0);
  expect(
    state.requests.some(
      (request) =>
        request.method === "DELETE" &&
        request.url.pathname === `/api/groups/${GROUP_ID}/tasks/${taskId}`,
    ),
  ).toBe(true);
});

test("[BR-GRP-21][BR-GRP-22][Integration] conflict refreshes the current subtask and concurrent delete reports semantic status", async ({
  page,
}) => {
  // Given
  let firstPatch = true;
  const task = makeTask(TASK_ID, "Conflict integration task", {
    subtasks: [
      {
        id: SUBTASK_ID,
        title: "Initial server title",
        titleVersion: 1,
        status: "TODO",
      },
    ],
  });
  const state = await setupGroupBackend(page, {
    tasks: [task],
    onSubtaskPatch: ({ subtask }) => {
      if (!firstPatch) return undefined;
      firstPatch = false;
      return {
        status: 409,
        message: "Subtask title changed.",
        latestTitle: "Latest server title",
      };
    },
    onSubtaskDelete: ({ task: currentTask, subtask }) => {
      currentTask.subtasks = currentTask.subtasks.filter(
        (item) => item.id !== subtask.id,
      );
      return { status: 404, message: "Subtask not found" };
    },
  });

  // When
  await page.goto(TASKS_URL);
  const card = page
    .locator("article")
    .filter({
      has: page.getByRole("heading", { name: "Conflict integration task" }),
    });
  await card
    .getByRole("button", {
      name: "Expand subtasks for Conflict integration task",
    })
    .click();
  await card.getByRole("button", { name: "Edit Initial server title" }).click();
  await card.getByRole("textbox", { name: "Subtask title" }).fill("Local edit");
  await card.getByRole("button", { name: "Confirm" }).click();

  // Then
  const conflictAlert = page.getByRole("alert");
  await expect(conflictAlert).toContainText("The title changed while you were editing");
  await expect(conflictAlert).toContainText("Latest server title");
  await expect(card.getByRole("textbox", { name: "Subtask title" }))
    .toHaveValue("Local edit");
  const freshTaskRequest = state.requests.find(
    (request) =>
      request.method === "GET" &&
      request.url.pathname === `/api/groups/${GROUP_ID}/tasks/${TASK_ID}`,
  );
  expect(freshTaskRequest).toBeDefined();

  // When
  await conflictAlert.getByRole("button", { name: "Use latest title" }).click();
  await card.getByRole("button", { name: "Confirm" }).click();

  // Then
  await expect(card.getByText("Latest server title", { exact: true })).toBeVisible();
  const titleWrites = state.requests.filter(
    (request) =>
      request.method === "PATCH" &&
      request.url.pathname.endsWith(`/tasks/${TASK_ID}/subtasks/${SUBTASK_ID}`),
  );
  expect(titleWrites[1].body).toEqual({
    title: "Latest server title",
    titleVersion: 2,
  });

  // When
  await card.getByRole("button", { name: "Delete Latest server title" }).click();
  const confirmation = card.getByRole("group", {
    name: "Delete “Latest server title”?",
  });
  await confirmation.getByRole("button", { name: "Delete" }).click();

  // Then
  await expect(
    page.getByText("This subtask was deleted by another team member."),
  ).toBeVisible();
  await expect(card.getByText("Latest server title", { exact: true })).toHaveCount(0);
  expect(
    state.requests.some(
      (request) =>
        request.method === "DELETE" &&
        request.url.pathname.endsWith(`/tasks/${TASK_ID}/subtasks/${SUBTASK_ID}`),
    ),
  ).toBe(true);
});

test("[AC-020-21][Integration] task.changed SSE refreshes the open chat task from the server", async ({
  page,
}) => {
  // Given
  let signalStreamStarted!: () => void;
  let releaseStream!: () => void;
  const streamStarted = new Promise<void>((resolve) => {
    signalStreamStarted = resolve;
  });
  const streamGate = new Promise<void>((resolve) => {
    releaseStream = resolve;
  });
  const state = await setupGroupBackend(page, {
    tasks: [makeTask(TASK_ID, "Before SSE update")],
    eventStream: async (route, group) => {
      signalStreamStarted();
      await streamGate;
      group.tasks[0].title = "After SSE update";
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
    },
  });

  // When
  await page.goto(`${TASKS_URL}?task=${TASK_ID}`);
  await expect(
    page.getByRole("heading", { name: "Before SSE update" }),
  ).toBeVisible();
  await streamStarted;
  releaseStream();

  // Then
  await expect(
    page.getByRole("heading", { name: "After SSE update" }),
  ).toBeVisible();
  expect(
    state.requests.filter(
      (request) =>
        request.method === "GET" &&
        request.url.pathname === `/api/groups/${GROUP_ID}/tasks/${TASK_ID}`,
    ).length,
  ).toBeGreaterThan(1);
});

test("[AC-027-14][AC-027-15][AC-027-16][Integration] edited AI text preview is confirmed and appears in GroupTasksPage", async ({
  page,
}) => {
  // Given
  const group = await setupGroupBackend(page, { tasks: [] });
  const ai = await installAiRoutes(page, group);

  // When
  await page.goto(TASKS_URL);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();
  const inputDialog = page.getByRole("dialog", {
    name: "Suggest Tasks with AI",
  });
  await inputDialog.getByRole("tab", { name: "Paste Text" }).click();
  await inputDialog
    .getByRole("textbox", {
      name: "Project requirements or meeting notes",
    })
    .fill("Requirements from the planning meeting.");
  await inputDialog
    .getByRole("button", { name: "Generate Suggestions" })
    .click();

  // Then
  const review = page.getByRole("dialog", {
    name: "Review & Edit Suggested Tasks",
  });
  await expect(review).toBeVisible();
  expect(ai.textRequests).toEqual([
    { text: "Requirements from the planning meeting." },
  ]);

  // When
  await review.getByPlaceholder("Task title", { exact: true }).fill(
    "Edited AI integration task",
  );
  await review.getByPlaceholder("Optional task description").fill(
    "Confirmed from edited preview",
  );
  await review.getByRole("button", { name: "Remove subtask" }).nth(1).click();
  await review
    .getByRole("button", { name: "Confirm & Create 1 Task(s)" })
    .click();

  // Then
  await expect(review).toHaveCount(0);
  expect(ai.confirmRequests).toEqual([
    [
      {
        title: "Edited AI integration task",
        description: "Confirmed from edited preview",
        deadline: null,
        assigneeId: null,
        subtasks: [{ title: "Review checklist" }],
      },
    ],
  ]);
  await expect(
    page.getByRole("heading", { name: "Edited AI integration task" }),
  ).toBeVisible();
});

for (const [kind, name, mimeType] of [
  ["PDF", "sample.pdf", "application/pdf"],
  [
    "DOCX",
    "sample.docx",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
] as const) {
  test(`[AC-027-2][Integration] ${kind} draft upload uses multipart and renders the returned task`, async ({
    page,
  }) => {
    // Given
    const group = await setupGroupBackend(page, { tasks: [] });
    const ai = await installAiRoutes(page, group);
    await page.goto(TASKS_URL);
    await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();

    // When
    await page.locator('input[type="file"]').setInputFiles({
      name,
      mimeType,
      buffer: Buffer.from("in-memory document"),
    });
    await page.getByRole("button", { name: "Generate Suggestions" }).click();

    // Then
    await expect(
      page.getByRole("dialog", { name: "Review & Edit Suggested Tasks" }),
    ).toBeVisible();
    expect(ai.fileRequests).toHaveLength(1);
    expect(ai.fileRequests[0].contentType).toContain("multipart/form-data");
    expect(ai.fileRequests[0].postData).toContain(name);
  });
}

test("[OQ-AI-08][AC-027-24][Integration] rejects a file above the current 20 MiB FE limit before calling the AI endpoint", async ({
  page,
}) => {
  // TODO: update when OQ-AI-08 / AC-027-24 finalized
  // Given
  const group = await setupGroupBackend(page, { tasks: [] });
  const ai = await installAiRoutes(page, group);
  await page.goto(TASKS_URL);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();

  // When
  await page.locator('input[type="file"]').setInputFiles({
    name: "over-limit.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.alloc(20 * 1024 * 1024 + 1),
  });

  // Then
  await expect(page.getByRole("alert")).toHaveText(
    "File size must not exceed 20 MiB.",
  );
  expect(ai.fileRequests).toHaveLength(0);
  expect(ai.textRequests).toHaveLength(0);
});

test("[AC-027-27][AC-027-29][Integration] quota response retains AI input and displays the FE quota state only", async ({
  page,
}) => {
  // Given
  const group = await setupGroupBackend(page, { tasks: [] });
  const ai = await installAiRoutes(page, group, {
    draftStatus: 429,
    draftMessage: "Quota exceeded",
    draftHeaders: { "Retry-After": "90", "X-AI-Limit": "daily" },
  });
  await page.goto(TASKS_URL);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();
  const dialog = page.getByRole("dialog", { name: "Suggest Tasks with AI" });
  await dialog.getByRole("tab", { name: "Paste Text" }).click();
  const prompt = dialog.getByRole("textbox", {
    name: "Project requirements or meeting notes",
  });
  await prompt.fill("Keep this draft input after a quota response.");

  // When
  await dialog.getByRole("button", { name: "Generate Suggestions" }).click();

  // Then
  await expect(page.getByRole("alert")).toContainText(
    "This team has used all 3 AI requests for today.",
  );
  await expect(prompt).toHaveValue(
    "Keep this draft input after a quota response.",
  );
  expect(ai.textRequests).toEqual([
    { text: "Keep this draft input after a quota response." },
  ]);
});

test("[AC-027-26][Integration] server error leaves the AI dialog open with its text available for retry", async ({
  page,
}) => {
  // Given
  const group = await setupGroupBackend(page, { tasks: [] });
  await installAiRoutes(page, group, {
    draftStatus: 500,
    draftMessage: "AI service is unavailable.",
  });
  await page.goto(TASKS_URL);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();
  const dialog = page.getByRole("dialog", { name: "Suggest Tasks with AI" });
  await dialog.getByRole("tab", { name: "Paste Text" }).click();
  const prompt = dialog.getByRole("textbox", {
    name: "Project requirements or meeting notes",
  });
  await prompt.fill("Retryable request body.");

  // When
  await dialog.getByRole("button", { name: "Generate Suggestions" }).click();

  // Then
  await expect(page.getByRole("alert")).toHaveText(
    "AI service is unavailable.",
  );
  await expect(dialog).toBeVisible();
  await expect(prompt).toHaveValue("Retryable request body.");
});

test("[AC-004-1][Integration] username change payload updates both profile sections", async ({
  page,
}) => {
  // Given
  const state = await setupAccountBackend(page);

  // When
  await page.goto("/profile");
  await page.getByRole("button", { name: "Change Username" }).click();
  const dialog = page.getByRole("dialog", { name: "Change username" });
  await dialog.getByRole("textbox", { name: "New username" }).fill("new_handle");
  await expect(dialog.getByText("Username available.")).toBeVisible();
  await dialog.getByRole("button", { name: "Save username" }).click();

  // Then
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("@new_handle", { exact: true }).first())
    .toBeVisible();
  await expect(
    page.getByRole("region", { name: "Host User" }).getByText("@new_handle"),
  ).toBeVisible();
  expect(state.usernameChanges).toEqual([{ username: "new_handle" }]);
  expect(state.user.username).toBe("new_handle");
});

test("[AC-004-3][Integration] username conflict rolls back account state and keeps the dialog retryable", async ({
  page,
}) => {
  // Given
  const state = await setupAccountBackend(page, {
    changeStatus: 409,
    changeMessage: "Username was just claimed by another user.",
  });

  // When
  await page.goto("/profile");
  await page.getByRole("button", { name: "Change Username" }).click();
  const dialog = page.getByRole("dialog", { name: "Change username" });
  await dialog.getByRole("textbox", { name: "New username" }).fill("taken_later");
  await expect(dialog.getByText("Username available.")).toBeVisible();
  await dialog.getByRole("button", { name: "Save username" }).click();

  // Then
  await expect(
    dialog.getByText("Username was just claimed by another user."),
  ).toBeVisible();
  await expect(dialog).toBeVisible();
  await expect(page.getByText("@host_user", { exact: true }).first())
    .toBeVisible();
  expect(state.usernameChanges).toEqual([{ username: "taken_later" }]);
  expect(state.user.username).toBe("host_user");
});

test("[FE-SMOKE][Pending AC][Integration] theme UI, DOM, storage, and reload stay consistent", async ({
  page,
}) => {
  // Pending AC: multi-tab sync, server-side preference, and reset on logout/account switch.
  // Given
  await installShell(page);

  // When
  await page.goto("/settings");

  // Then
  await expect(page.getByRole("radio", { name: /Light/ })).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  // When
  await page.getByRole("radio", { name: /Dark/ }).click();

  // Then
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), THEME_KEY),
  ).toBe("dark");

  // When
  await page.reload();

  // Then
  await expect(page.getByRole("radio", { name: /Dark/ })).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("[FE-SMOKE][Integration] theme storage exception reports fallback while updating the document", async ({
  page,
}) => {
  // Given
  await page.addInitScript((key) => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name: string, value: string) {
      if (name === key) throw new DOMException("Storage quota/security error");
      setItem.call(this, name, value);
    };
  }, THEME_KEY);
  await installShell(page);
  await page.goto("/settings");

  // When
  await page.getByRole("radio", { name: /Dark/ }).click();

  // Then
  await expect(page.getByRole("alert")).toHaveText(
    "Could not save this theme in your browser.",
  );
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

for (const [action, resultStatus, resultText] of [
  ["accept", "ACCEPTED", "You joined the team"],
  ["reject", "REJECTED", "Invitation declined"],
] as const) {
  test(`[AC-016-1][AC-016-4][Integration] invitation ${action} posts the exact path/action and shows returned state`, async ({
    page,
  }) => {
    // Given
    await installShell(page);
    let submittedBody: unknown;
    let submittedUrl = "";
    await page.route(
      `**/api/invitations/${INVITATION_TOKEN}/respond`,
      async (route) => {
        submittedUrl = route.request().url();
        submittedBody = route.request().postDataJSON();
        await fulfillJson(route, {
          groupId: GROUP_ID,
          groupName: "Invitation integration team",
          status: resultStatus,
        });
      },
    );

    // When
    await page.goto(`/invitations/${INVITATION_TOKEN}?action=${action}`);

    // Then
    await expect(page.getByText(resultText)).toBeVisible();
    expect(new URL(submittedUrl).pathname).toBe(
      `/api/invitations/${INVITATION_TOKEN}/respond`,
    );
    expect(submittedBody).toEqual({ action });
    await expect(
      page.getByRole("heading", { name: "Invitation integration team" }),
    ).toBeVisible();
  });
}

test("[AC-016-3][Integration] expired invitation response displays the service error without backend assertions", async ({
  page,
}) => {
  // Given
  await installShell(page);
  let expiredPath = "";
  await page.route(
    `**/api/invitations/${INVITATION_TOKEN}/respond`,
    async (route) => {
      expiredPath = new URL(route.request().url()).pathname;
      await fulfillJson(route, null, 410, "This invitation has expired.");
    },
  );

  // When
  await page.goto(`/invitations/${INVITATION_TOKEN}?action=accept`);

  // Then
  await expect(page.getByRole("alert")).toHaveText(
    "This invitation has expired.",
  );
  expect(expiredPath).toBe(`/api/invitations/${INVITATION_TOKEN}/respond`);
});
