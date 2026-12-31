/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

import app from "../../src/app";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";

// 1. TEST DATA

const groupId = randomUUID();

const hostId = randomUUID();
const workerId = randomUUID();
const outsiderId = randomUUID();
const pendingId = randomUUID();

const AI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

const validDraft = {
  meetingDate: "2026-12-01",
  tasks: [
    {
      title: "Hoàn thành báo cáo",
      description: null,
      deadlineText: "thứ Sáu tuần sau",
      subtasks: [
        { title: "Tổng hợp số liệu" },
      ],
    },
  ],
};

// 2. HTTP INTEGRATION TESTS

test("[SUITE] AI API: authentication, permissions and draft generation", async (t) => {
  const originalQuery = pool.query;
  const originalFetch = globalThis.fetch;

  const originalProvider = process.env.AI_PROVIDER;
  const originalKey = process.env.AI_API_KEY;
  const originalModel = process.env.AI_MODEL;

  let server: ReturnType<typeof app.listen> | undefined;
  let baseUrl = "";

  let dailyFull = false;
  let successfulReservations = 0;
  let aiCalls = 0;
  let roleLookups = 0;
  let capturedAiRequest: unknown = null;
  let mockedAiStatus = 200;
  let mockedAiOutput: unknown = validDraft;

  process.env.AI_PROVIDER = "gemini";
  process.env.AI_API_KEY = "mock-api-key";
  process.env.AI_MODEL = "mock-model";

  // 3. MOCK DATABASE

  (pool as any).query = async (
    query: unknown,
    values?: unknown[],
  ) => {
    const sql = String(query)
      .replace(/\s+/g, " ")
      .toLowerCase();

    if (sql.includes("from users")) {
      const userId = values?.[0];

      if (userId === pendingId) {
        return {
          rows: [{ id: pendingId, username: null }],
          rowCount: 1,
        };
      }

      if (
        userId === hostId ||
        userId === workerId ||
        userId === outsiderId
      ) {
        return {
          rows: [{ id: userId, username: "test_user" }],
          rowCount: 1,
        };
      }

      return { rows: [], rowCount: 0 };
    }

    if (sql.includes("from group_ai_usage")) return { rows: [] };
    if (sql.includes("insert into group_ai_usage")) {
      if (dailyFull) return { rows: [] };
      successfulReservations++;
      return { rows: [{ calls: 1 }] };
    }
    if (sql.includes("from groups g")) {
      roleLookups++;

      const queriedGroupId = values?.[0];
      const queriedUserId = values?.[1];

      if (queriedGroupId !== groupId) {
        return { rows: [], rowCount: 0 };
      }

      if (queriedUserId === hostId) {
        return {
          rows: [{ role: "HOST" }],
          rowCount: 1,
        };
      }

      if (queriedUserId === workerId) {
        return {
          rows: [{ role: "WORKER" }],
          rowCount: 1,
        };
      }

      return { rows: [], rowCount: 0 };
    }

    throw new Error(`Unexpected database query: ${sql}`);
  };

  // 4. MOCK AI PROVIDER

  globalThis.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const url = String(input);

    if (url !== AI_ENDPOINT) {
      throw new Error(`Unexpected external request: ${url}`);
    }

    aiCalls++;

    capturedAiRequest = JSON.parse(
      String(init?.body),
    ) as unknown;

    if (mockedAiStatus !== 200) {
      return Response.json(
        { error: "Mock AI failure" },
        { status: mockedAiStatus },
      );
    }

    return Response.json({
      choices: [
        {
          finish_reason: "stop",
          message: {
            role: "assistant",
            content: JSON.stringify(mockedAiOutput),
          },
        },
      ],
    });
  };

  // 5. REQUEST HELPERS

  function sessionCookie(userId: string): string {
    const token = jwt.sign(
      { userId },
      env.jwtSecret,
      { expiresIn: "1h" },
    );

    return `session=${token}`;
  }

  function sendRequest(
    userId: string | null,
    body: unknown,
    targetGroupId: string = groupId,
  ): Promise<Response> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (userId !== null) {
      headers.Cookie = sessionCookie(userId);
    }

    return originalFetch(
      `${baseUrl}/api/groups/${targetGroupId}/ai/draft/text`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      },
    );
  }

  try {
    server = await new Promise<
      ReturnType<typeof app.listen>
    >((resolve) => {
      const listener = app.listen(
        0,
        "127.0.0.1",
        () => resolve(listener),
      );
    });

    const address = server.address();

    if (!address || typeof address === "string") {
      throw new Error("Could not start test server");
    }

    baseUrl = `http://127.0.0.1:${address.port}`;

    // 6. UNAUTHENTICATED USER

    await t.test("[AC-027-6] Reject unauthenticated requests", async () => {
      const before = aiCalls;

      const response = await sendRequest(
        null,
        { text: "Hoàn thành báo cáo" },
      );

      assert.equal(response.status, 401);
      assert.equal(aiCalls, before);
    });

    // 7. INVALID SESSION

    await t.test("[AC-027-6] Reject invalid session tokens", async () => {
      const before = aiCalls;

      const response = await originalFetch(
        `${baseUrl}/api/groups/${groupId}/ai/draft/text`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: "session=invalid-token",
          },
          body: JSON.stringify({
            text: "Hoàn thành báo cáo",
          }),
        },
      );

      assert.equal(response.status, 401);
      assert.equal(aiCalls, before);
    });

    // 8. USER WITHOUT USERNAME

    await t.test("[AC-002-1] Reject users without usernames", async () => {
      const before = aiCalls;

      const response = await sendRequest(
        pendingId,
        { text: "Hoàn thành báo cáo" },
      );

      assert.equal(response.status, 403);
      assert.equal(aiCalls, before);
    });

    // 9. WORKER PERMISSIONS

    await t.test("[AC-027-6] Reject Worker before calling LLM", async () => {
      const before = aiCalls;

      const response = await sendRequest(
        workerId,
        { text: "Hoàn thành báo cáo" },
      );

      assert.equal(response.status, 403);
      assert.equal(aiCalls, before);
    });

    // 10. OUTSIDER PERMISSIONS

    await t.test("[AC-027-6] Reject outsider before calling LLM", async () => {
      const before = aiCalls;

      const response = await sendRequest(
        outsiderId,
        { text: "Hoàn thành báo cáo" },
      );

      assert.equal(response.status, 404);
      assert.equal(aiCalls, before);
    });

    // 11. INVALID GROUP ID

    await t.test("[TECH] Reject invalid group ID", async () => {
      const before = aiCalls;
      const beforeLookups = roleLookups;

      const response = await sendRequest(
        hostId,
        { text: "Hoàn thành báo cáo" },
        "invalid-group-id",
      );

      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
      assert.equal(roleLookups, beforeLookups);
    });

    // 12. INVALID TEXT

    await t.test("[AC-027-5] Reject empty text without calling LLM", async () => {
      const before = aiCalls;

      const response = await sendRequest(
        hostId,
        { text: "   " },
      );

      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
    });

    // 13. HOST DRAFT GENERATION

    await t.test("[AC-027-1][AC-027-8][AC-027-22] Host can generate a valid AI draft", async () => {
      const before = aiCalls;

      const response = await sendRequest(
        hostId,
        {
          text: [
            "Biên bản họp ngày 01/12/2026.",
            "Email: son@example.com",
            "CCCD: 001234567890",
            "Hoàn thành báo cáo trước thứ Sáu tuần sau.",
          ].join("\n"),
        },
      );

      assert.equal(response.status, 200);
      assert.equal(aiCalls, before + 1);

      const body = (await response.json()) as {
        status: number;
        data: {
          tasks: {
            title: string;
            deadline: string | null;
            subtasks: { title: string }[];
          }[];
        };
      };

      assert.equal(body.status, 200);
      assert.equal(body.data.tasks.length, 1);

      assert.equal(
        body.data.tasks[0].title,
        "Hoàn thành báo cáo",
      );

      assert.equal(
        body.data.tasks[0].deadline,
        "2026-12-11T23:59:00+07:00",
      );

      assert.deepEqual(
        body.data.tasks[0].subtasks,
        [{ title: "Tổng hợp số liệu" }],
      );

      const aiRequest = capturedAiRequest as {
        messages: {
          role: string;
          content: string;
        }[];
      };

      const userMessage = aiRequest.messages.find(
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
    });

    // 14. PROVIDER ERROR

    await t.test("[AC-027-26][AC-027-32] Handle LLM provider failure", async () => {
      const before = aiCalls;
      const reservationsBefore = successfulReservations;
      mockedAiStatus = 503;

      try {
        const response = await sendRequest(
          hostId,
          { text: "Hoàn thành báo cáo" },
        );

        assert.equal(response.status, 503);
        assert.equal(aiCalls, before + 1);
        assert.equal(successfulReservations, reservationsBefore + 1);
      } finally {
        mockedAiStatus = 200;
      }
    });

    // 15. INVALID AI OUTPUT

    await t.test("[AC-027-26] Reject invalid AI output structure", async () => {
      mockedAiOutput = {
        invalidField: true,
      };

      try {
        const response = await sendRequest(
          hostId,
          { text: "Hoàn thành báo cáo" },
        );

        assert.equal(response.status, 503);
      } finally {
        mockedAiOutput = validDraft;
      }
    });

    await t.test("[AC-027-27] Fourth Host request is throttled before the provider call", async () => {
      const response = await sendRequest(hostId, { text: "Prepare the report" });
      assert.equal(response.status, 429);
      const seconds = Number(response.headers.get("Retry-After"));
      assert.ok(seconds > 0 && seconds <= 20);
    });

    // Advance past one refill interval without sleeping.
    const originalNow = Date.now;
    const afterRefill = originalNow() + 20001;
    Date.now = () => afterRefill;
    await t.test("[AC-027-29] Daily group limit blocks LLM calls without consuming the restored token", async () => {
      const before = aiCalls;
      dailyFull = true;
      try {
        const response = await sendRequest(hostId, { text: "Prepare the report" });
        assert.equal(response.status, 429);
        assert.equal(response.headers.get("X-AI-Limit"), "daily");
        const retry = Number(response.headers.get("Retry-After"));
        assert.ok(retry > 0 && retry <= 86400);
        assert.equal(aiCalls, before);
      } finally {
        dailyFull = false;
      }
    });
    // 16. EMPTY DRAFT

    await t.test("[AC-027-25] Return an empty draft when no tasks are found", async () => {
      mockedAiOutput = {
        meetingDate: null,
        tasks: [],
      };

      try {
        const response = await sendRequest(
          hostId,
          { text: "Cuộc họp không có công việc mới" },
        );

        assert.equal(response.status, 200);

        const body = (await response.json()) as {
          data: { tasks: unknown[] };
        };

        assert.deepEqual(body.data.tasks, []);
      } finally {
        Date.now = originalNow;
        mockedAiOutput = validDraft;
      }
    });
  } finally {
    // 17. CLEANUP

    globalThis.fetch = originalFetch;
    pool.query = originalQuery;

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

    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }
  }
});
