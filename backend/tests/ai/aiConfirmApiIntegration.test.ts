/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

import app from "../../src/app";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";
import { consumeDraftToken } from "../../src/services/ai/aiDraftLimit";

// 1. TEST DATA

const groupId = randomUUID();
const hostId = randomUUID();
const workerId = randomUUID();
const outsiderId = randomUUID();
const pendingId = randomUUID();
const memberId = randomUUID();

const validDraft = {
  tasks: [
    {
      title: "Hoàn thành báo cáo đã chỉnh sửa",
      description: "Báo cáo cuối kỳ",
      deadline: "2026-12-15T23:59:00+07:00",
      assigneeId: memberId,
      subtasks: [
        { title: "Tổng hợp số liệu" },
        { title: "Viết nội dung" },
      ],
    },
    {
      title: "Thiết kế slide",
      description: null,
      deadline: null,
      assigneeId: null,
      subtasks: [{ title: "Thiết kế bố cục" }],
    },
  ],
};

// 2. TEST STATE

interface QueryRecord {
  sql: string;
  params: unknown[];
}

let queries: QueryRecord[] = [];
let connections = 0;
let releases = 0;
let taskInserts = 0;
let subtaskInserts = 0;
let aiCalls = 0;

let allowAssignee = true;
let failTaskAt = 0;

function resetState(): void {
  queries = [];
  connections = 0;
  releases = 0;
  taskInserts = 0;
  subtaskInserts = 0;
  aiCalls = 0;
  allowAssignee = true;
  failTaskAt = 0;
}

function countQueries(prefix: string): number {
  return queries.filter((query) =>
    query.sql.startsWith(prefix),
  ).length;
}

// 3. HTTP INTEGRATION TEST

test("[SUITE] AI Confirm API: HTTP integration", async (t) => {
  const originalQuery = pool.query;
  const originalConnect = pool.connect;
  const originalFetch = globalThis.fetch;

  let server: ReturnType<typeof app.listen> | undefined;
  let baseUrl = "";

  // 4. MOCK DATABASE

  (pool as any).query = async (
    query: unknown,
    params: unknown[] = [],
  ) => {
    const sql = String(query)
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

    if (sql.includes("from users")) {
      const userId = params[0];

      return {
        rows: [
          {
            id: userId,
            username:
              userId === pendingId ? null : "test_user",
          },
        ],
        rowCount: 1,
      };
    }

    if (sql.includes("from groups g")) {
      const requestedGroup = params[0];
      const requestedUser = params[1];

      if (requestedGroup !== groupId) {
        return { rows: [], rowCount: 0 };
      }

      if (requestedUser === hostId) {
        return {
          rows: [{ role: "HOST" }],
          rowCount: 1,
        };
      }

      if (requestedUser === workerId) {
        return {
          rows: [{ role: "WORKER" }],
          rowCount: 1,
        };
      }

      return { rows: [], rowCount: 0 };
    }

    throw new Error(`Unexpected pool query: ${sql}`);
  };

  const client = {
    async query(
      query: string,
      params: unknown[] = [],
    ) {
      const sql = query
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      queries.push({ sql, params });

      if (
        sql === "begin" ||
        sql === "commit" ||
        sql === "rollback"
      ) {
        return { rows: [], rowCount: null };
      }

      if (
        sql.includes("from groups g") &&
        sql.includes("for share of g")
      ) {
        assert.deepEqual(params, [groupId, hostId]);

        return {
          rows: [{ role: "HOST" }],
          rowCount: 1,
        };
      }

      if (
        sql.includes("from group_members gm") &&
        sql.includes("union")
      ) {
        const requestedIds = params[1] as string[];

        const rows = allowAssignee
          ? requestedIds
            .filter((id) => id === memberId)
            .map((id) => ({ id }))
          : [];

        return {
          rows,
          rowCount: rows.length,
        };
      }

      if (sql.startsWith("insert into tasks")) {
        taskInserts++;

        if (taskInserts === failTaskAt) {
          throw new Error(
            "Simulated task INSERT failure",
          );
        }

        return {
          rows: [{ id: randomUUID() }],
          rowCount: 1,
        };
      }

      if (sql.startsWith("insert into subtasks")) {
        subtaskInserts++;

        return {
          rows: [],
          rowCount: 1,
        };
      }

      throw new Error(`Unexpected client query: ${sql}`);
    },

    release() {
      releases++;
    },
  };

  (pool as any).connect = async () => {
    connections++;
    return client;
  };

  // 5. PREVENT EXTERNAL AI CALLS

  globalThis.fetch = async (): Promise<Response> => {
    aiCalls++;

    throw new Error(
      "Confirm API must not call an AI provider",
    );
  };

  // 6. REQUEST HELPERS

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
      `${baseUrl}/api/groups/${targetGroupId}/ai/confirm`,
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

    // 7. AUTHENTICATION

    await t.test("[AC-034-5] Reject unauthenticated user", async () => {
      resetState();

      const response = await sendRequest(
        null,
        validDraft,
      );

      assert.equal(response.status, 401);
      assert.equal(connections, 0);
      assert.equal(aiCalls, 0);
    });

    await t.test("[AC-002-1] Reject user without username", async () => {
      resetState();

      const response = await sendRequest(
        pendingId,
        validDraft,
      );

      assert.equal(response.status, 403);
      assert.equal(connections, 0);
      assert.equal(aiCalls, 0);
    });

    // 8. PERMISSIONS

    await t.test("[AC-034-5] reject Worker before transaction", async () => {
      resetState();

      const response = await sendRequest(
        workerId,
        validDraft,
      );

      assert.equal(response.status, 403);
      assert.equal(connections, 0);
      assert.equal(taskInserts, 0);
    });

    await t.test("[AC-034-5] reject outsider before transaction", async () => {
      resetState();

      const response = await sendRequest(
        outsiderId,
        validDraft,
      );

      assert.equal(response.status, 404);
      assert.equal(connections, 0);
      assert.equal(taskInserts, 0);
    });

    // 9. INVALID GROUP ID

    await t.test("[TECH] Reject invalid group ID", async () => {
      resetState();

      const response = await sendRequest(
        hostId,
        validDraft,
        "invalid-group-id",
      );

      assert.equal(response.status, 400);
      assert.equal(connections, 0);
    });

    // 10. INVALID TASK TITLE

    await t.test("[AC-034-3] reject invalid task title without INSERT", async () => {
      resetState();

      const response = await sendRequest(
        hostId,
        {
          tasks: [
            {
              ...validDraft.tasks[0],
              title: "   ",
            },
          ],
        },
      );

      assert.equal(response.status, 400);
      assert.equal(connections, 0);
      assert.equal(taskInserts, 0);
    });

    // 11. INVALID ASSIGNEE FORMAT

    await t.test("[AC-034-3] Reject invalid assignee UUID", async () => {
      resetState();

      const response = await sendRequest(
        hostId,
        {
          tasks: [
            {
              ...validDraft.tasks[0],
              assigneeId: "invalid-uuid",
            },
          ],
        },
      );

      assert.equal(response.status, 400);
      assert.equal(connections, 0);
      assert.equal(taskInserts, 0);
    });

    // 12. NON-MEMBER ASSIGNEE

    await t.test(
      "[AC-034-3] reject mixed valid and invalid tasks before transaction",
      async () => {
        resetState();

        const response = await sendRequest(hostId, {
          tasks: [
            validDraft.tasks[0],
            {
              ...validDraft.tasks[1],
              title: "   ",
            },
          ],
        });

        assert.equal(response.status, 400);
        assert.equal(connections, 0);
        assert.equal(taskInserts, 0);
        assert.equal(subtaskInserts, 0);
        assert.equal(aiCalls, 0);
      },
    );

    await t.test(
      "[AC-034-7] reject empty confirmation before transaction",
      async () => {
        resetState();

        const response = await sendRequest(hostId, {
          tasks: [],
        });

        assert.equal(response.status, 400);
        assert.equal(connections, 0);
        assert.equal(taskInserts, 0);
        assert.equal(subtaskInserts, 0);
        assert.equal(aiCalls, 0);
      },
    );

    // 13. SUCCESSFUL CONFIRM

    await t.test("[AC-034-1][AC-034-2] confirm edited tasks and subtasks", async () => {
      resetState();

      const response = await sendRequest(
        hostId,
        validDraft,
      );

      assert.equal(response.status, 201);

      const body = (await response.json()) as {
        status: number;
        data: {
          taskIds: string[];
          createdTasks: number;
          createdSubtasks: number;
        };
      };

      assert.equal(body.status, 201);
      assert.equal(body.data.createdTasks, 2);
      assert.equal(body.data.createdSubtasks, 3);
      assert.equal(body.data.taskIds.length, 2);

      assert.equal(taskInserts, 2);
      assert.equal(subtaskInserts, 3);
      assert.equal(connections, 1);
      assert.equal(releases, 1);
      assert.equal(aiCalls, 0);

      assert.equal(countQueries("begin"), 1);
      assert.equal(countQueries("commit"), 1);
      assert.equal(countQueries("rollback"), 0);

      const taskQueries = queries.filter(
        (query) =>
          query.sql.startsWith("insert into tasks"),
      );

      assert.equal(
        taskQueries[0].params[2],
        "Hoàn thành báo cáo đã chỉnh sửa",
      );

      assert.equal(
        taskQueries[0].params[4],
        "2026-12-15T23:59:00+07:00",
      );

      assert.equal(
        taskQueries[0].params[1],
        memberId,
      );

      assert.equal(
        taskQueries[1].params[1],
        null,
      );

      for (const query of taskQueries) {
        assert.match(
          query.sql,
          /'todo', null/,
        );
      }
    });

    await t.test("[AC-034-8] confirm succeeds without consuming draft quota", async () => {
      resetState();
      // Fill the bucket immediately before Confirm; Confirm must not require a draft token.
      const now = Date.now();
      const refunds = Array.from({ length: 3 }, () => consumeDraftToken(hostId, now));
      try {
        const response = await sendRequest(hostId, validDraft);
        assert.equal(response.status, 201);
        assert.equal(aiCalls, 0);
        assert.equal(queries.filter(q => q.sql.includes("group_ai_usage")).length, 0);
      } finally {
        refunds.forEach(refund => refund());
      }
      // Confirm with available credit must leave all three tokens available.
      const after = Date.now();
      const response = await sendRequest(hostId, validDraft);
      assert.equal(response.status, 201);
      const checks = Array.from({ length: 3 }, () => consumeDraftToken(hostId, after));
      checks.forEach(refund => refund());
    });

    // 14. TRANSACTION FAILURE

    await t.test("[AC-034-6] INSERT failure triggers rollback", async () => {
      resetState();
      failTaskAt = 2;

      const response = await sendRequest(
        hostId,
        validDraft,
      );

      assert.equal(response.status, 500);

      assert.equal(taskInserts, 2);

      assert.equal(countQueries("begin"), 1);
      assert.equal(countQueries("rollback"), 1);
      assert.equal(countQueries("commit"), 0);

      assert.equal(releases, 1);
      assert.equal(aiCalls, 0);
    });
  } finally {
    // 15. CLEANUP

    pool.query = originalQuery;
    pool.connect = originalConnect;
    globalThis.fetch = originalFetch;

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
