import { expect, test } from "@playwright/test";
import {
  DraftLimitError,
  GroupRequestError,
  confirmAiDraft,
  createAiFileDraft,
  createAiTextDraft,
  createGroupTask,
  deleteGroupSubtask,
  fetchGroupTasks,
  inviteGroupMember,
} from "../src/features/groups/api";
import {
  changeUsername,
  checkUsernameAvailability,
  getCurrentUser,
} from "../src/features/auth/api";
import {
  validateEmail,
  validateNewPassword,
  validatePassword,
} from "../src/features/auth/validation";
import { evaluateTaskTiming, toBackendStatus } from "../src/features/tasks/api";

const GROUP_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "11111111-1111-4111-8111-111111111111";
const TASK_ID = "44444444-4444-4444-8444-444444444444";
const SUBTASK_ID = "88888888-8888-4888-8888-888888888888";

type RequestRecord = {
  url: string;
  method: string;
  credentials?: RequestCredentials;
  headers: Headers;
  body: BodyInit | null | undefined;
};

const requests: RequestRecord[] = [];
const originalFetch = globalThis.fetch;

function jsonResponse(
  data: unknown,
  status = 200,
  message = "Success",
  headers: Record<string, string> = {},
) {
  return new Response(
    status === 204
      ? null
      : JSON.stringify({ status, message, data }),
    {
      status,
      headers: { "Content-Type": "application/json", ...headers },
    },
  );
}

function stubFetch(
  respond: (request: RequestRecord) => Response | Promise<Response>,
) {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const request: RequestRecord = {
      url:
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url,
      method: init?.method ?? "GET",
      credentials: init?.credentials,
      headers: new Headers(init?.headers),
      body: init?.body,
    };
    requests.push(request);
    return respond(request);
  }) as typeof fetch;
}

function parsedBody(request: RequestRecord) {
  return typeof request.body === "string"
    ? JSON.parse(request.body)
    : request.body;
}

test.beforeEach(() => {
  requests.length = 0;
});

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("[AC-020-3][AC-020-5][AC-020-9][Unit] group-task filters and pagination build the expected query", async () => {
  // Given
  stubFetch(() =>
    jsonResponse({
      items: [],
      pagination: { page: 3, limit: 20, total: 48 },
    }),
  );

  // When
  const result = await fetchGroupTasks(
    GROUP_ID,
    3,
    "IN_PROGRESS",
    USER_ID,
  );

  // Then
  const request = requests[0];
  const url = new URL(request.url, "http://localhost");
  expect(url.pathname).toBe(`/api/groups/${GROUP_ID}/tasks`);
  expect(Object.fromEntries(url.searchParams)).toEqual({
    page: "3",
    limit: "20",
    status: "IN_PROGRESS",
    assigneeId: USER_ID,
  });
  expect(request.method).toBe("GET");
  expect(request.credentials).toBe("include");
  expect(request.headers.get("Content-Type")).toBe("application/json");
  expect(result.pagination).toEqual({ page: 3, limit: 20, total: 48 });
});

test("[AC-020-3][Unit] all-filters query omits optional status and assignee parameters", async () => {
  // Given
  stubFetch(() =>
    jsonResponse({ items: [], pagination: { page: 1, limit: 20, total: 0 } }),
  );

  // When
  await fetchGroupTasks(GROUP_ID, 1, "all", "all");

  // Then
  const url = new URL(requests[0].url, "http://localhost");
  expect(Object.fromEntries(url.searchParams)).toEqual({
    page: "1",
    limit: "20",
  });
});

for (const status of [400, 401, 403, 404, 409, 429, 500]) {
  test(`[FE-SMOKE][Unit] group API preserves HTTP ${status} and server error message`, async () => {
    // Given
    stubFetch(() =>
      jsonResponse(null, status, `mock ${status} response`),
    );

    // When
    const request = fetchGroupTasks(GROUP_ID, 1, "all", "all");

    // Then
    let thrown: unknown;
    try {
      await request;
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(GroupRequestError);
    if (!(thrown instanceof GroupRequestError)) {
      throw new Error("Expected GroupRequestError");
    }
    expect(thrown.status).toBe(status);
    expect(thrown.message).toBe(`mock ${status} response`);
  });
}

test("[AC-017-1][Unit] task creation sends the JSON contract and includes session credentials", async () => {
  // Given
  const createdTask = { id: TASK_ID, title: "Contract task" };
  stubFetch(() => jsonResponse(createdTask, 201));

  // When
  const result = await createGroupTask(GROUP_ID, {
    title: "Contract task",
    description: "Description",
    deadline: null,
    assigneeId: USER_ID,
  });

  // Then
  expect(result).toEqual(createdTask);
  expect(requests[0]).toMatchObject({
    url: `/api/groups/${GROUP_ID}/tasks`,
    method: "POST",
    credentials: "include",
  });
  expect(parsedBody(requests[0])).toEqual({
    title: "Contract task",
    description: "Description",
    deadline: null,
    assigneeId: USER_ID,
  });
});

test("[AC-022-1][Unit] subtask deletion accepts a 204 response without parsing JSON", async () => {
  // Given
  stubFetch(() => jsonResponse(null, 204));

  // When
  await deleteGroupSubtask(GROUP_ID, TASK_ID, SUBTASK_ID);

  // Then
  expect(requests[0]).toMatchObject({
    url: `/api/groups/${GROUP_ID}/tasks/${TASK_ID}/subtasks/${SUBTASK_ID}`,
    method: "DELETE",
    credentials: "include",
  });
});

test("[AC-027-1][Unit] AI text drafting sends the text JSON to the encoded group endpoint", async () => {
  // Given
  const groupId = "group/id with spaces";
  const draft = { tasks: [{ title: "Draft", description: null, deadline: null, subtasks: [] }] };
  stubFetch(() => jsonResponse(draft));

  // When
  const result = await createAiTextDraft(groupId, "Requirements text");

  // Then
  expect(requests[0].url).toBe(
    `/api/groups/${encodeURIComponent(groupId)}/ai/draft/text`,
  );
  expect(requests[0].method).toBe("POST");
  expect(parsedBody(requests[0])).toEqual({ text: "Requirements text" });
  expect(result).toEqual(draft);
});

test("[AC-027-2][Unit] AI file drafting uses multipart FormData without forcing a JSON content type", async () => {
  // Given
  const file = new File(["PDF bytes"], "sample.pdf", {
    type: "application/pdf",
  });
  stubFetch(() => jsonResponse({ tasks: [] }));

  // When
  const result = await createAiFileDraft(GROUP_ID, file);

  // Then
  expect(requests[0].url).toBe(`/api/groups/${GROUP_ID}/ai/draft/file`);
  expect(requests[0].method).toBe("POST");
  expect(requests[0].credentials).toBe("include");
  expect(requests[0].body).toBeInstanceOf(FormData);
  expect((requests[0].body as FormData).get("file")).toMatchObject({
    name: "sample.pdf",
    type: "application/pdf",
  });
  expect(requests[0].headers.has("Content-Type")).toBe(false);
  expect(result).toEqual({ tasks: [] });
});

test("[AC-027-14][AC-027-15][Unit] AI confirmation sends the final tasks payload", async () => {
  // Given
  stubFetch(() => jsonResponse({ createdCount: 1 }));
  const tasks = [
    {
      title: "Reviewed task",
      description: "Edited",
      deadline: null,
      assigneeId: USER_ID,
      subtasks: [{ title: "First subtask" }],
    },
  ];

  // When
  await confirmAiDraft(GROUP_ID, tasks);

  // Then
  expect(requests[0].url).toBe(`/api/groups/${GROUP_ID}/ai/confirm`);
  expect(requests[0].method).toBe("POST");
  expect(parsedBody(requests[0])).toEqual({ tasks });
});

test("[AC-027-27][AC-027-29][Unit] AI draft quota errors expose retry seconds and daily classification", async () => {
  // Given
  stubFetch(() =>
    jsonResponse(null, 429, "Daily request limit", {
      "Retry-After": "90",
      "X-AI-Limit": "daily",
    }),
  );

  // When
  const request = createAiTextDraft(GROUP_ID, "text");

  // Then
  let thrown: unknown;
  try {
    await request;
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(DraftLimitError);
  if (!(thrown instanceof DraftLimitError)) {
    throw new Error("Expected DraftLimitError");
  }
  expect(thrown.seconds).toBe(90);
  expect(thrown.daily).toBe(true);
});

test("[AC-015-1][Unit] invitation creation uses the encoded group endpoint and username JSON", async () => {
  // Given
  stubFetch(() =>
    jsonResponse({
      id: "invitation-1",
      status: "PENDING",
      expiresAt: "2027-01-01T00:00:00.000Z",
    }),
  );

  // When
  const result = await inviteGroupMember("team/id", "worker_one");

  // Then
  expect(requests[0].url).toBe(
    `/api/groups/${encodeURIComponent("team/id")}/invitations`,
  );
  expect(requests[0].method).toBe("POST");
  expect(parsedBody(requests[0])).toEqual({ username: "worker_one" });
  expect(result.status).toBe("PENDING");
});

test("[AC-004-1][AC-004-2][Unit] username availability query and change request preserve their API contracts", async () => {
  // Given
  stubFetch((request) =>
    request.url.includes("username-availability")
      ? jsonResponse({ username: "new_handle", available: true })
      : jsonResponse({
          user: {
            id: USER_ID,
            email: "user@example.test",
            displayName: "Test User",
            avatarUrl: null,
            username: "new_handle",
            createdAt: "2026-01-01T00:00:00.000Z",
          },
        }),
  );

  // When
  const availability = await checkUsernameAvailability("new_handle");
  const changed = await changeUsername("new_handle");

  // Then
  expect(availability).toEqual({ username: "new_handle", available: true });
  expect(changed.username).toBe("new_handle");
  expect(requests[0].url).toBe(
    "/api/users/username-availability?username=new_handle",
  );
  expect(requests[0].credentials).toBe("include");
  expect(requests[1].url).toBe("/api/users/me/username/change");
  expect(requests[1].method).toBe("PATCH");
  expect(parsedBody(requests[1])).toEqual({ username: "new_handle" });
});

test("[FE-SMOKE][Unit] current-user API treats 401 as signed out and surfaces server failures", async () => {
  // Given
  stubFetch(() => jsonResponse(null, 401, "Unauthenticated"));

  // When
  const user = await getCurrentUser();

  // Then
  expect(user).toBeNull();

  // Given
  stubFetch(() => jsonResponse(null, 500, "Account service unavailable"));

  // When
  const failure = getCurrentUser();

  // Then
  await expect(failure).rejects.toThrow("Could not load your account (HTTP 500).");
});

test("[AC-021-3][Unit] task status mapping covers all frontend statuses", () => {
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

test("[BR-TASK-07][AC-020-8][Unit] deadline helper distinguishes overdue, completed, and missing deadlines", () => {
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

test("[AC-028-3][FE-SMOKE][Unit] account validation helpers reject malformed email and weak passwords", () => {
  // Given
  const malformedEmail = "not-an-email";
  const weakPassword = "short";
  const missingRequirements = "long-enough-but-lowercase";

  // When
  const emailError = validateEmail(malformedEmail);
  const lengthError = validatePassword(weakPassword);
  const policyError = validateNewPassword(missingRequirements);

  // Then
  expect(emailError).toBe("Enter a valid email address.");
  expect(lengthError).toBe("Use at least 6 characters.");
  expect(policyError).toBe("Include at least one uppercase letter.");
});

