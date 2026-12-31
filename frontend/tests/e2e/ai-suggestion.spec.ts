import { expect, test, type Page, type Route } from "@playwright/test";

const HOST_ID = "11111111-1111-4111-8111-111111111111";
const WORKER_ID = "33333333-3333-4333-8333-333333333333";
const GROUP_ID = "22222222-2222-4222-8222-222222222222";
const MEMBER_ID = "44444444-4444-4444-8444-444444444444";

type Member = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

type DraftTask = {
  title: string;
  description: string | null;
  deadline: string | null;
  subtasks: { title: string }[];
};

type ConfirmTask = {
  title: string;
  description?: string | null;
  deadline?: string | null;
  assigneeId?: string | null;
  subtasks: { title: string }[];
};

type GroupTask = {
  id: string;
  groupId: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  deadline: string | null;
  isOverdue: boolean;
  assignee: Member | null;
  subtasks: { id: string; title: string; titleVersion: number; status: "TODO" }[];
  createdAt: string;
  updatedAt: string;
};

type AiMockState = {
  role: "HOST" | "WORKER";
  members: Member[];
  drafts: DraftTask[];
  tasks: GroupTask[];
  textRequests: { text: string }[];
  fileRequests: { contentType: string | null; postData: string | null }[];
  confirmRequests: ConfirmTask[][];
};

type AiPageOptions = {
  role?: "HOST" | "WORKER";
  drafts?: DraftTask[];
  draftStatus?: number;
  draftMessage?: string;
  draftHeaders?: Record<string, string>;
  confirmStatus?: number;
  confirmMessage?: string;
};

const hostUser = {
  id: HOST_ID,
  email: "host@example.test",
  displayName: "Host User",
  avatarUrl: null,
  username: "host_user",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const members: Member[] = [
  {
    id: HOST_ID,
    username: "host_user",
    displayName: "Host User",
    avatarUrl: null,
  },
  {
    id: WORKER_ID,
    username: "worker_one",
    displayName: "Worker One",
    avatarUrl: null,
  },
];

const sampleDraft: DraftTask[] = [
  {
    title: "Prepare the launch checklist",
    description: "Collect launch requirements",
    deadline: null,
    subtasks: [{ title: "Review risks" }, { title: "Confirm owners" }],
  },
];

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

function groupTask(
  id: string,
  input: ConfirmTask,
  memberList: Member[],
): GroupTask {
  return {
    id,
    groupId: GROUP_ID,
    title: input.title,
    description: input.description ?? null,
    status: "TODO",
    deadline: input.deadline ?? null,
    isOverdue: false,
    assignee: input.assigneeId
      ? memberList.find((member) => member.id === input.assigneeId) ?? null
      : null,
    subtasks: input.subtasks.map((subtask, index) => ({
      id: `55555555-5555-4555-8555-${String(index + 1).padStart(12, "0")}`,
      title: subtask.title,
      titleVersion: 1,
      status: "TODO",
    })),
    createdAt: "2026-12-30T00:00:00.000Z",
    updatedAt: "2026-12-30T00:00:00.000Z",
  };
}

async function setupAiPage(
  page: Page,
  options: AiPageOptions = {},
): Promise<AiMockState> {
  const state: AiMockState = {
    role: options.role ?? "HOST",
    members,
    drafts: options.drafts ?? sampleDraft,
    tasks: [],
    textRequests: [],
    fileRequests: [],
    confirmRequests: [],
  };
  const draftStatus = options.draftStatus ?? 200;
  const confirmStatus = options.confirmStatus ?? 200;

  await page.route("**/api/auth/me", (route) =>
    fulfillJson(route, {
      user: state.role === "HOST" ? hostUser : {
        ...hostUser,
        ...members[1],
        email: "worker@example.test",
      },
    }),
  );
  await page.route("**/api/tasks", (route) => fulfillJson(route, []));
  await page.route("**/api/groups", (route) =>
    fulfillJson(route, [
      {
        id: GROUP_ID,
        name: "AI Test Group",
        description: "AI suggestions test group",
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
    ]),
  );
  await page.route(/\/api\/groups\/[^/]+\/members$/, (route) =>
    fulfillJson(route, state.members),
  );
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
  await page.route(/\/api\/groups\/[^/]+\/tasks\?.*$/, async (route) => {
    const url = new URL(route.request().url());
    const pageNumber = Number(url.searchParams.get("page") ?? "1");
    const limit = Number(url.searchParams.get("limit") ?? "20");
    const offset = (pageNumber - 1) * limit;
    await fulfillJson(route, {
      items: state.tasks.slice(offset, offset + limit),
      pagination: { page: pageNumber, limit, total: state.tasks.length },
    });
  });
  await page.route(/\/api\/groups\/[^/]+\/ai\/draft\/text$/, async (route) => {
    state.textRequests.push(
      route.request().postDataJSON() as { text: string },
    );
    await fulfillJson(
      route,
      draftStatus === 200 ? { tasks: state.drafts } : null,
      draftStatus,
      options.draftMessage ?? "AI service unavailable.",
      options.draftHeaders,
    );
  });
  await page.route(/\/api\/groups\/[^/]+\/ai\/draft\/file$/, async (route) => {
    state.fileRequests.push({
      contentType: await route.request().headerValue("content-type"),
      postData: route.request().postData(),
    });
    await fulfillJson(
      route,
      draftStatus === 200 ? { tasks: state.drafts } : null,
      draftStatus,
      options.draftMessage ?? "AI service unavailable.",
      options.draftHeaders,
    );
  });
  await page.route(/\/api\/groups\/[^/]+\/ai\/confirm$/, async (route) => {
    const body = route.request().postDataJSON() as { tasks: ConfirmTask[] };
    state.confirmRequests.push(body.tasks);
    if (confirmStatus !== 200) {
      await fulfillJson(
        route,
        null,
        confirmStatus,
        options.confirmMessage ?? "Could not save suggested tasks.",
      );
      return;
    }
    const start = state.tasks.length;
    state.tasks.push(
      ...body.tasks.map((task, index) =>
        groupTask(
          `66666666-6666-4666-8666-${String(start + index + 1).padStart(12, "0")}`,
          task,
          state.members,
        ),
      ),
    );
    await fulfillJson(route, { createdCount: body.tasks.length });
  });

  return state;
}

const groupTasksUrl = `/team/groups/${GROUP_ID}/tasks`;

test("[AC-027-6] Host sees pf-ai-fab and opens AiTaskSuggestionModal; Worker does not get the control", async ({
  page,
}) => {
  // Given
  const state = await setupAiPage(page);

  // When
  await page.goto(groupTasksUrl);
  const fab = page.getByRole("button", { name: "Open AI Task Suggestion" });

  // Then
  await expect(fab).toBeVisible();

  // When
  await fab.click();

  // Then
  await expect(
    page.getByRole("dialog", { name: "Suggest Tasks with AI" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Given: switch the mocked session to a different team member.
  state.role = "WORKER";

  // When
  await page.reload();

  // Then: wait for the team and its tasks to load before checking permissions.
  await expect(page.getByRole("region", { name: "Team task statistics" })).toBeVisible();
  await expect(page.getByText("No tasks found.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Open AI Task Suggestion" }),
  ).toHaveCount(0);
});

test("[AC-027-1][AC-027-5][AC-033-2] Paste text generates an unsaved task preview; empty text is rejected", async ({
  page,
}) => {
  // Given
  const state = await setupAiPage(page);
  await page.goto(groupTasksUrl);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Paste Text" }).click();
  const textInput = dialog.getByRole("textbox", {
    name: "Project requirements or meeting notes",
  });

  // When
  await textInput.fill("   ");
  await dialog.getByRole("button", { name: "Generate Suggestions" }).click();

  // Then
  await expect(dialog.getByRole("alert")).toHaveText(
    "Please enter project requirements or task notes.",
  );
  expect(state.textRequests).toHaveLength(0);

  // When
  await textInput.fill(
    "Prepare a launch checklist and review the release risks.",
  );
  await dialog.getByRole("button", { name: "Generate Suggestions" }).click();

  // Then
  const review = page.getByRole("dialog", {
    name: "Review & Edit Suggested Tasks",
  });
  await expect(review.getByPlaceholder("Task title", { exact: true })).toHaveValue(
    "Prepare the launch checklist",
  );
  await expect(review.getByPlaceholder("Subtask title").first()).toHaveValue(
    "Review risks",
  );
  expect(state.textRequests).toEqual([
    { text: "Prepare a launch checklist and review the release risks." },
  ]);
  expect(state.tasks).toHaveLength(0);
});

test("[AC-027-2] Host uploads a PDF from memory and sees the draft preview", async ({
  page,
}) => {
  // Given
  const state = await setupAiPage(page);
  await page.goto(groupTasksUrl);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();

  // When
  await page.locator('input[type="file"]').setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.7\nMock PDF contents"),
  });
  await page.getByRole("button", { name: "Generate Suggestions" }).click();

  // Then
  await expect(
    page.getByRole("dialog", { name: "Review & Edit Suggested Tasks" }),
  ).toBeVisible();
  await expect(page.getByPlaceholder("Task title", { exact: true })).toHaveValue(
    "Prepare the launch checklist",
  );
  expect(state.fileRequests).toHaveLength(1);
  expect(state.fileRequests[0].contentType).toContain("multipart/form-data");
  expect(state.fileRequests[0].postData).toContain("sample.pdf");
});

test("[AC-027-2] Host uploads a DOCX from memory and sees the draft preview", async ({
  page,
}) => {
  // Given
  const state = await setupAiPage(page);
  await page.goto(groupTasksUrl);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();

  // When
  await page.locator('input[type="file"]').setInputFiles({
    name: "sample.docx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: Buffer.from("Mock DOCX contents"),
  });
  await page.getByRole("button", { name: "Generate Suggestions" }).click();

  // Then
  await expect(
    page.getByRole("dialog", { name: "Review & Edit Suggested Tasks" }),
  ).toBeVisible();
  await expect(page.getByPlaceholder("Task title", { exact: true })).toHaveValue(
    "Prepare the launch checklist",
  );
  expect(state.fileRequests).toHaveLength(1);
  expect(state.fileRequests[0].contentType).toContain("multipart/form-data");
  expect(state.fileRequests[0].postData).toContain("sample.docx");
});

test("[AC-027-3][AC-027-30] Unsupported and over-limit files are rejected by current FE validation", async ({
  page,
}) => {
  // TODO: update if OQ-AI-08 / AC-027-24 changes
  // Given
  const state = await setupAiPage(page);
  await page.goto(groupTasksUrl);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();
  const fileInput = page.locator('input[type="file"]');

  // When
  await page.getByRole("button", { name: "Generate Suggestions" }).click();

  // Then
  await expect(page.getByRole("alert")).toHaveText(
    "Please select a PDF or DOCX file first.",
  );
  expect(state.fileRequests).toHaveLength(0);

  // When
  await fileInput.setInputFiles({
    name: "sample.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Unsupported input"),
  });

  // Then
  await expect(page.getByRole("alert")).toHaveText(
    "Only PDF (.pdf) and Word (.docx) files are supported.",
  );
  expect(state.fileRequests).toHaveLength(0);

  // When
  await fileInput.setInputFiles({
    name: "over-limit.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.alloc(20 * 1024 * 1024 + 1),
  });

  // Then
  await expect(page.getByRole("alert")).toHaveText(
    "File size must not exceed 20 MiB.",
  );
  expect(state.fileRequests).toHaveLength(0);
});

test("[AC-033-1][AC-033-5][AC-034-1][AC-034-2] Edited preview payload is confirmed and appears in group tasks", async ({
  page,
}) => {
  // Given
  const state = await setupAiPage(page, {
    drafts: [
      {
        title: "Original AI title",
        description: "Original description",
        deadline: null,
        subtasks: [{ title: "Keep this subtask" }, { title: "Remove this subtask" }],
      },
    ],
  });
  await page.goto(groupTasksUrl);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();
  const inputDialog = page.getByRole("dialog", {
    name: "Suggest Tasks with AI",
  });
  await inputDialog.getByRole("tab", { name: "Paste Text" }).click();
  await inputDialog
    .getByRole("textbox", {
      name: "Project requirements or meeting notes",
    })
    .fill("Create a delivery task.");
  await inputDialog
    .getByRole("button", { name: "Generate Suggestions" })
    .click();

  // When
  const review = page.getByRole("dialog", {
    name: "Review & Edit Suggested Tasks",
  });
  await review.getByPlaceholder("Task title", { exact: true }).fill("  Final delivery task  ");
  await review
    .getByPlaceholder("Optional task description")
    .fill("  Confirm the edited output  ");
  await review.getByLabel("Deadline Date").fill("2027-01-02");
  await review.getByLabel("Deadline Time").fill("09:30");
  const assignee = review.getByLabel("Assignee (Optional)");
  await expect(assignee.locator("option")).toHaveCount(3);
  await expect(assignee.locator("option")).toHaveText(["Unassigned", "@host_user", "@worker_one"]);
  await assignee.selectOption(WORKER_ID);
  await review.getByPlaceholder("Subtask title").first().fill("Refined subtask");
  await review.getByRole("button", { name: "Remove subtask" }).last().click();

  // Then
  expect(state.tasks).toHaveLength(0);
  await expect(review.getByPlaceholder("Task title", { exact: true })).toHaveValue(
    "  Final delivery task  ",
  );

  // When
  await review
    .getByRole("button", { name: "Confirm & Create 1 Task(s)" })
    .click();

  // Then
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Final delivery task", exact: true }),
  ).toBeVisible();
  expect(state.confirmRequests).toEqual([
    [
      {
        title: "Final delivery task",
        description: "Confirm the edited output",
        deadline: "2027-01-02T09:30:00+07:00",
        assigneeId: WORKER_ID,
        subtasks: [{ title: "Refined subtask" }],
      },
    ],
  ]);
});

test("[AC-027-25][AC-027-26] Empty AI results and server errors keep the modal on input with feedback", async ({
  page,
}) => {
  // Given
  const state = await setupAiPage(page, { drafts: [] });
  await page.goto(groupTasksUrl);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();
  const dialog = page.getByRole("dialog", { name: "Suggest Tasks with AI" });
  await dialog.getByRole("tab", { name: "Paste Text" }).click();
  await dialog
    .getByRole("textbox", {
      name: "Project requirements or meeting notes",
    })
    .fill("Requirements with no actionable tasks.");

  // When
  await dialog.getByRole("button", { name: "Generate Suggestions" }).click();

  // Then
  await expect(dialog.getByRole("alert")).toContainText(
    "AI did not suggest any tasks.",
  );
  await expect(dialog).toHaveAccessibleName("Suggest Tasks with AI");
  expect(state.tasks).toHaveLength(0);

  // Given
  await page.goto(groupTasksUrl);
  const failedState = await setupAiPage(page, {
    draftStatus: 500,
    draftMessage: "AI service is unavailable.",
  });

  // When
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();
  const failedDialog = page.getByRole("dialog", {
    name: "Suggest Tasks with AI",
  });
  await failedDialog.getByRole("tab", { name: "Paste Text" }).click();
  const textInput = failedDialog.getByRole("textbox", {
    name: "Project requirements or meeting notes",
  });
  await textInput.fill("Create one task.");
  await failedDialog
    .getByRole("button", { name: "Generate Suggestions" })
    .click();

  // Then
  await expect(failedDialog.getByRole("alert")).toHaveText(
    "AI service is unavailable.",
  );
  await expect(textInput).toHaveValue("Create one task.");
  await expect(failedDialog).toHaveAccessibleName("Suggest Tasks with AI");
  expect(failedState.tasks).toHaveLength(0);
});

test("[AC-027-29] Mocked daily quota error shows the FE quota message and keeps input", async ({
  page,
}) => {
  // Given
  const state = await setupAiPage(page, {
    draftStatus: 429,
    draftMessage: "Daily AI limit reached.",
    draftHeaders: { "Retry-After": "120", "X-AI-Limit": "daily" },
  });
  await page.goto(groupTasksUrl);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Paste Text" }).click();
  const textInput = dialog.getByRole("textbox", {
    name: "Project requirements or meeting notes",
  });
  await textInput.fill("Create a plan from these requirements.");

  // When
  await dialog.getByRole("button", { name: "Generate Suggestions" }).click();

  // Then
  await expect(dialog.getByRole("alert")).toContainText(
    "This team has used all 3 AI requests for today.",
  );
  await expect(textInput).toHaveValue(
    "Create a plan from these requirements.",
  );
  await expect(
    dialog.getByRole("button", { name: "Generate Suggestions" }),
  ).toBeDisabled();
  expect(state.textRequests).toEqual([
    { text: "Create a plan from these requirements." },
  ]);
  expect(state.confirmRequests).toHaveLength(0);
});

test("[UC-034] A confirm API error keeps the edited preview available for retry", async ({
  page,
}) => {
  // Given
  const state = await setupAiPage(page, {
    confirmStatus: 400,
    confirmMessage: "Every task must have a title.",
  });
  await page.goto(groupTasksUrl);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();
  const inputDialog = page.getByRole("dialog");
  await inputDialog.getByRole("tab", { name: "Paste Text" }).click();
  await inputDialog
    .getByRole("textbox", {
      name: "Project requirements or meeting notes",
    })
    .fill("Create a task.");
  await inputDialog
    .getByRole("button", { name: "Generate Suggestions" })
    .click();
  const review = page.getByRole("dialog", {
    name: "Review & Edit Suggested Tasks",
  });
  await review.getByPlaceholder("Task title", { exact: true }).fill("Retained preview");

  // When
  await review
    .getByRole("button", { name: "Confirm & Create 1 Task(s)" })
    .click();

  // Then
  await expect(review.getByRole("alert")).toHaveText(
    "Every task must have a title.",
  );
  await expect(review.getByPlaceholder("Task title", { exact: true })).toHaveValue(
    "Retained preview",
  );
  await expect(review).toBeVisible();
  expect(state.confirmRequests).toHaveLength(1);
  expect(state.tasks).toHaveLength(0);
});

test("[AC-033-3][AC-033-4] empty Review disables Confirm and adding a task restores it", async ({ page }) => {
  const state = await setupAiPage(page, {
    drafts: [{ title: "Draft task", description: null, deadline: null, subtasks: [] }],
  });
  await page.goto(groupTasksUrl);
  await page.getByRole("button", { name: "Open AI Task Suggestion" }).click();
  const input = page.getByRole("dialog", { name: "Suggest Tasks with AI" });
  await input.getByRole("tab", { name: "Paste Text" }).click();
  await input.getByRole("textbox", { name: "Project requirements or meeting notes" }).fill("Create one task.");
  await input.getByRole("button", { name: "Generate Suggestions" }).click();
  const review = page.getByRole("dialog", { name: "Review & Edit Suggested Tasks" });
  await review.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(review.getByText("Add at least one task to enable Confirm.")).toBeVisible();
  await expect(review.getByRole("button", { name: /Confirm & Create/ })).toBeDisabled();
  await review.getByRole("button", { name: "+ Add Task", exact: true }).click();
  await review.getByPlaceholder("Task title", { exact: true }).fill("Replacement");
  await expect(review.getByRole("button", { name: /Confirm & Create/ })).toBeEnabled();
  await review.getByRole("button", { name: "+ Add subtask", exact: true }).click();
  await review.getByPlaceholder("Subtask title").fill("Added");
  await expect(review.getByPlaceholder("Subtask title")).toHaveValue("Added");
  await review.getByRole("button", { name: "Remove subtask" }).click();
  await expect(review.getByPlaceholder("Subtask title")).toHaveCount(0);
  expect(state.confirmRequests).toHaveLength(0);
  expect(state.tasks).toHaveLength(0);
});
