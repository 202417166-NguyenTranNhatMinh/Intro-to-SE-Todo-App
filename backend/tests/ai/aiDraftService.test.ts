/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import { generateAiDraft } from "../../src/services/ai/aiDraftService";

// 1. MOCK HELPERS

type MockResponder = (
  url: string,
  init?: RequestInit,
) => Promise<Response>;

function createCompletion(data: unknown): Response {
  return Response.json({
    choices: [
      {
        finish_reason: "stop",
        message: {
          role: "assistant",
          content: JSON.stringify(data),
        },
      },
    ],
  });
}

async function withMockedLlm(
  responder: MockResponder,
  runTest: () => Promise<void>,
): Promise<void> {
  const originalFetch = globalThis.fetch;

  const originalProvider = process.env.AI_PROVIDER;
  const originalKey = process.env.AI_API_KEY;
  const originalModel = process.env.AI_MODEL;

  process.env.AI_PROVIDER = "gemini";
  process.env.AI_API_KEY = "mock-api-key";
  process.env.AI_MODEL = "mock-model";

  globalThis.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    return responder(String(input), init);
  };

  try {
    await runTest();
  } finally {
    globalThis.fetch = originalFetch;

    if (originalProvider === undefined) {
      delete process.env.AI_PROVIDER;
    } else {
      process.env.AI_PROVIDER = originalProvider;
    }

    if (originalKey === undefined) {
      delete process.env.AI_API_KEY;
    } else {
      process.env.AI_API_KEY = originalKey;
    }

    if (originalModel === undefined) {
      delete process.env.AI_MODEL;
    } else {
      process.env.AI_MODEL = originalModel;
    }
  }
}

// 2. VALID DRAFT AND RELATIVE DEADLINE

test("[AC-027-1][AC-027-8] AI Draft: generate valid tasks with relative deadlines", async () => {
  const llmOutput = {
    meetingDate: "2026-12-01",
    tasks: [
      {
        title: "Hoàn thành báo cáo",
        description: "Báo cáo cuối kỳ",
        deadlineText: "thứ Sáu tuần sau",
        subtasks: [
          { title: "Tổng hợp số liệu" },
          { title: "Viết nội dung" },
        ],
      },
    ],
  };

  await withMockedLlm(
    async () => createCompletion(llmOutput),
    async () => {
      const result = await generateAiDraft(
        "Biên bản họp ngày 01/12/2026",
      );

      assert.deepEqual(result, {
        tasks: [
          {
            title: "Hoàn thành báo cáo",
            description: "Báo cáo cuối kỳ",
            deadline: "2026-12-11T23:59:00+07:00",
            subtasks: [
              { title: "Tổng hợp số liệu" },
              { title: "Viết nội dung" },
            ],
          },
        ],
      });
    },
  );
});

// 3. EXPLICIT DEADLINE

test("[AC-027-11] AI Draft: preserve explicit date and time", async () => {
  await withMockedLlm(
    async () =>
      createCompletion({
        meetingDate: null,
        tasks: [
          {
            title: "Thiết kế slide",
            deadlineText: "14:30 ngày 15/12/2026",
            subtasks: [],
          },
        ],
      }),
    async () => {
      const result = await generateAiDraft(
        "Thiết kế slide trước 14:30 ngày 15/12/2026",
      );

      assert.equal(
        result.tasks[0].deadline,
        "2026-12-15T14:30:00+07:00",
      );
    },
  );
});

// 4. MISSING MEETING DATE

test("[AC-027-9] AI Draft: unresolved relative deadline becomes null", async () => {
  await withMockedLlm(
    async () =>
      createCompletion({
        meetingDate: null,
        tasks: [
          {
            title: "Hoàn thành báo cáo",
            deadlineText: "thứ Sáu tuần sau",
            subtasks: [],
          },
        ],
      }),
    async () => {
      const result = await generateAiDraft(
        "Hoàn thành báo cáo vào thứ Sáu tuần sau",
      );

      assert.equal(result.tasks[0].deadline, null);
    },
  );
});

// 5. INVALID TASKS AND SUBTASKS

test("[AC-027-23] AI Draft: discard invalid items and retain valid items", async () => {
  await withMockedLlm(
    async () =>
      createCompletion({
        meetingDate: null,
        tasks: [
          {
            title: "",
            subtasks: [],
          },
          {
            title: "Task hợp lệ",
            subtasks: [
              { title: "Subtask hợp lệ" },
              { title: "" },
              { title: 123 },
            ],
          },
          {
            title: 123,
            subtasks: [],
          },
        ],
      }),
    async () => {
      const result = await generateAiDraft(
        "Cần hoàn thành task hợp lệ",
      );

      assert.deepEqual(result, {
        tasks: [
          {
            title: "Task hợp lệ",
            description: null,
            deadline: null,
            subtasks: [
              { title: "Subtask hợp lệ" },
            ],
          },
        ],
      });
    },
  );
});

// 6. UNKNOWN AND FORBIDDEN FIELDS

test("[AC-027-7][AC-027-23] AI Draft: remove assignees, importance and unknown fields", async () => {
  await withMockedLlm(
    async () =>
      createCompletion({
        meetingDate: "2026-12-01",
        groupId: "fake-group",
        tasks: [
          {
            title: "Hoàn thành slide",
            description: null,
            deadlineText: null,
            assigneeId: "fake-user",
            assignee: "Nguyễn Văn A",
            importance: "HIGH",
            priority: "URGENT",
            status: "DONE",
            subtasks: [
              {
                title: "Thiết kế",
                assigneeId: "fake-user",
              },
            ],
          },
        ],
      }),
    async () => {
      const result = await generateAiDraft(
        "Hoàn thành slide",
      );

      assert.deepEqual(result, {
        tasks: [
          {
            title: "Hoàn thành slide",
            description: null,
            deadline: null,
            subtasks: [
              { title: "Thiết kế" },
            ],
          },
        ],
      });
    },
  );
});

// 7. EMPTY TASK LIST

test("[AC-027-25] AI Draft: allow empty task draft", async () => {
  await withMockedLlm(
    async () =>
      createCompletion({
        meetingDate: null,
        tasks: [],
      }),
    async () => {
      const result = await generateAiDraft(
        "Nội dung cuộc họp không có công việc cụ thể",
      );

      assert.deepEqual(result, {
        tasks: [],
      });
    },
  );
});

// 8. PRIVACY AND SINGLE LLM CALL

test("[AC-027-22] AI Draft: redact private information and call LLM once", async () => {
  let callCount = 0;

  await withMockedLlm(
    async (_url, init) => {
      callCount++;

      const body = JSON.parse(
        String(init?.body),
      ) as {
        messages: {
          role: string;
          content: string;
        }[];
      };

      const userMessage = body.messages.find(
        (message) => message.role === "user",
      );

      assert.ok(userMessage);

      const source = JSON.parse(
        userMessage.content,
      ) as {
        sourceDocument: string;
      };

      assert.match(source.sourceDocument, /\[EMAIL\]/);
      assert.match(source.sourceDocument, /\[ID\]/);

      assert.doesNotMatch(
        source.sourceDocument,
        /son@example\.com/,
      );

      assert.doesNotMatch(
        source.sourceDocument,
        /001234567890/,
      );

      assert.match(
        source.sourceDocument,
        /15\/12\/2026/,
      );

      return createCompletion({
        meetingDate: null,
        tasks: [
          {
            title: "Viết báo cáo",
            deadlineText: "15/12/2026",
            subtasks: [],
          },
        ],
      });
    },
    async () => {
      const result = await generateAiDraft(
        [
          "Email: son@example.com",
          "CCCD: 001234567890",
          "Viết báo cáo trước 15/12/2026",
        ].join("\n"),
      );

      assert.equal(result.tasks.length, 1);

      assert.equal(
        result.tasks[0].deadline,
        "2026-12-15T23:59:00+07:00",
      );
    },
  );

  assert.equal(callCount, 1);
});

// 9. INVALID LLM JSON

test("[AC-027-26] AI Draft: reject invalid JSON from LLM", async () => {
  await withMockedLlm(
    async () =>
      Response.json({
        choices: [
          {
            finish_reason: "stop",
            message: {
              content: "not valid JSON",
            },
          },
        ],
      }),
    async () => {
      await assert.rejects(
        () => generateAiDraft("Viết báo cáo"),
        /AI returned invalid JSON/,
      );
    },
  );
});

// 10. INVALID LLM STRUCTURE

test("[AC-027-26] AI Draft: reject invalid task draft structure", async () => {
  await withMockedLlm(
    async () =>
      createCompletion({
        meetingDate: null,
        invalidField: [],
      }),
    async () => {
      await assert.rejects(
        () => generateAiDraft("Viết báo cáo"),
        /AI returned an invalid task draft structure/,
      );
    },
  );
});

// 11. PROVIDER ERROR

test("[AC-027-26] AI Draft: propagate provider errors safely", async () => {
  await withMockedLlm(
    async () =>
      Response.json(
        { error: "Simulated provider failure" },
        { status: 503 },
      ),
    async () => {
      await assert.rejects(
        () => generateAiDraft("Viết báo cáo"),
        /AI service is temporarily unavailable/,
      );
    },
  );
});

// 12. INVALID SOURCE INPUT

test("[AC-027-5] AI Draft: reject empty input without calling LLM", async () => {
  let callCount = 0;

  await withMockedLlm(
    async () => {
      callCount++;

      return createCompletion({
        meetingDate: null,
        tasks: [],
      });
    },
    async () => {
      await assert.rejects(
        () => generateAiDraft("   "),
        /Text content is empty/,
      );
    },
  );

  assert.equal(callCount, 0);
});
