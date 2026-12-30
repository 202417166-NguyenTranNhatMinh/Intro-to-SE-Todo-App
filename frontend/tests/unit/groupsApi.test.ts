import { expect, test } from "vitest";
import { createFetchMock } from "./helpers/mockFetch";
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
} from "../../src/features/groups/api";

const GROUP_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "11111111-1111-4111-8111-111111111111";
const TASK_ID = "44444444-4444-4444-8444-444444444444";
const SUBTASK_ID = "88888888-8888-4888-8888-888888888888";

const { requests, jsonResponse, stubFetch, parsedBody } = createFetchMock();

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
