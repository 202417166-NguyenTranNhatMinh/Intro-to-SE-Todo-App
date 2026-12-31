
/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";

import { pool } from "../../src/config/db";
import { AppError } from "../../src/utils/AppError";
import { confirmAiDraftForUser } from "../../src/services/ai/aiConfirmService";

// 1. TEST DATA

const groupId = randomUUID();
const hostId = randomUUID();
const workerId = randomUUID();
const outsiderId = randomUUID();
const memberId = randomUUID();

function createValidDraft() {
  return {
    tasks: [
      {
        title: "Hoàn thành báo cáo",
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
        subtasks: [],
      },
    ],
  };
}

// 2. DATABASE MOCK

interface MockOptions {
  acceptAssignee?: boolean;
  failSubtaskInsert?: boolean;
}

function mockDatabase(options: MockOptions = {}) {
  const originalQuery = pool.query;
  const originalConnect = pool.connect;

  const queries: string[] = [];

  let roleQueries = 0;
  let connectCalls = 0;
  let releaseCalls = 0;
  let taskInserts = 0;
  let subtaskInserts = 0;

  (pool as any).query = async (
    query: unknown,
    params?: unknown[],
  ) => {
    const sql = String(query)
      .replace(/\s+/g, " ")
      .toLowerCase();

    if (sql.includes("from groups g")) {
      roleQueries++;

      assert.equal(params?.[0], groupId);

      const userId = params?.[1];

      if (userId === hostId) {
        return {
          rows: [{ role: "HOST" }],
          rowCount: 1,
        };
      }

      if (userId === workerId) {
        return {
          rows: [{ role: "WORKER" }],
          rowCount: 1,
        };
      }

      return {
        rows: [],
        rowCount: 0,
      };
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

      queries.push(sql);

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

        const rows =
          options.acceptAssignee === false
            ? []
            : requestedIds
                .filter((id) => id === memberId)
                .map((id) => ({ id }));

        return {
          rows,
          rowCount: rows.length,
        };
      }

      if (sql.startsWith("insert into tasks")) {
        taskInserts++;

        return {
          rows: [{ id: randomUUID() }],
          rowCount: 1,
        };
      }

      if (sql.startsWith("insert into subtasks")) {
        subtaskInserts++;

        if (options.failSubtaskInsert) {
          throw new Error(
            "Simulated subtask INSERT failure",
          );
        }

        return {
          rows: [],
          rowCount: 1,
        };
      }

      throw new Error(`Unexpected client query: ${sql}`);
    },

    release() {
      releaseCalls++;
    },
  };

  (pool as any).connect = async () => {
    connectCalls++;
    return client;
  };

  return {
    queries,

    get roleQueries() {
      return roleQueries;
    },

    get connectCalls() {
      return connectCalls;
    },

    get releaseCalls() {
      return releaseCalls;
    },

    get taskInserts() {
      return taskInserts;
    },

    get subtaskInserts() {
      return subtaskInserts;
    },

    restore() {
      pool.query = originalQuery;
      pool.connect = originalConnect;
    },
  };
}

function assertBadRequest(error: unknown): boolean {
  return (
    error instanceof AppError &&
    error.status === 400
  );
}

// 3. SERVICE TESTS

test("[SUITE] AI Confirm Service: validation and transaction", async (t) => {
  await t.test(
    "[AC-027-15][AC-027-16] Host can confirm valid tasks and subtasks",
    async () => {
      const mock = mockDatabase();

      try {
        const result = await confirmAiDraftForUser(
          hostId,
          groupId,
          createValidDraft(),
        );

        assert.equal(result.createdTasks, 2);
        assert.equal(result.createdSubtasks, 2);
        assert.equal(result.taskIds.length, 2);

        assert.equal(mock.roleQueries, 1);
        assert.equal(mock.connectCalls, 1);
        assert.equal(mock.releaseCalls, 1);
        assert.equal(mock.taskInserts, 2);
        assert.equal(mock.subtaskInserts, 2);

        assert.equal(
          mock.queries.filter((q) => q === "begin").length,
          1,
        );

        assert.equal(
          mock.queries.filter((q) => q === "commit").length,
          1,
        );

        assert.equal(
          mock.queries.filter((q) => q === "rollback").length,
          0,
        );
      } finally {
        mock.restore();
      }
    },
  );

  // 4. PERMISSION TESTS

  await t.test(
    "[AC-027-19] Worker cannot confirm AI draft",
    async () => {
      const mock = mockDatabase();

      try {
        await assert.rejects(
          () =>
            confirmAiDraftForUser(
              workerId,
              groupId,
              createValidDraft(),
            ),
          (error: unknown) =>
            error instanceof AppError &&
            error.status === 403,
        );

        assert.equal(mock.roleQueries, 1);
        assert.equal(mock.connectCalls, 0);
        assert.equal(mock.taskInserts, 0);
      } finally {
        mock.restore();
      }
    },
  );

  await t.test(
    "[AC-027-19] Outsider cannot confirm AI draft",
    async () => {
      const mock = mockDatabase();

      try {
        await assert.rejects(
          () =>
            confirmAiDraftForUser(
              outsiderId,
              groupId,
              createValidDraft(),
            ),
          (error: unknown) =>
            error instanceof AppError &&
            error.status === 404,
        );

        assert.equal(mock.connectCalls, 0);
        assert.equal(mock.taskInserts, 0);
      } finally {
        mock.restore();
      }
    },
  );

  // 5. INPUT VALIDATION TESTS

  await t.test(
    "[AC-027-17] Invalid task title prevents database writes",
    async () => {
      const mock = mockDatabase();

      try {
        const draft = createValidDraft();
        draft.tasks[1].title = "   ";

        await assert.rejects(
          () =>
            confirmAiDraftForUser(
              hostId,
              groupId,
              draft,
            ),
          assertBadRequest,
        );

        assert.equal(mock.roleQueries, 1);
        assert.equal(mock.connectCalls, 0);
        assert.equal(mock.taskInserts, 0);
      } finally {
        mock.restore();
      }
    },
  );

  await t.test(
    "[AC-027-17] Invalid assignee UUID prevents database writes",
    async () => {
      const mock = mockDatabase();

      try {
        const draft = createValidDraft();
        (draft.tasks[0] as { assigneeId: string | null }).assigneeId = "invalid-uuid";

        await assert.rejects(
          () =>
            confirmAiDraftForUser(
              hostId,
              groupId,
              draft,
            ),
          assertBadRequest,
        );

        assert.equal(mock.connectCalls, 0);
        assert.equal(mock.taskInserts, 0);
      } finally {
        mock.restore();
      }
    },
  );

  await t.test(
    "[AC-027-17] Invalid deadline prevents database writes",
    async () => {
      const mock = mockDatabase();

      try {
        const draft = createValidDraft();
        draft.tasks[0].deadline = "tomorrow";

        await assert.rejects(
          () =>
            confirmAiDraftForUser(
              hostId,
              groupId,
              draft,
            ),
          assertBadRequest,
        );

        assert.equal(mock.connectCalls, 0);
        assert.equal(mock.taskInserts, 0);
      } finally {
        mock.restore();
      }
    },
  );

  // 6. ASSIGNEE VALIDATION

  await t.test(
    "[AC-027-18] Non-member assignee triggers rollback",
    async () => {
      const mock = mockDatabase({
        acceptAssignee: false,
      });

      try {
        await assert.rejects(
          () =>
            confirmAiDraftForUser(
              hostId,
              groupId,
              createValidDraft(),
            ),
          assertBadRequest,
        );

        assert.equal(mock.connectCalls, 1);
        assert.equal(mock.taskInserts, 0);
        assert.equal(mock.subtaskInserts, 0);

        assert.ok(mock.queries.includes("rollback"));
        assert.ok(!mock.queries.includes("commit"));

        assert.equal(mock.releaseCalls, 1);
      } finally {
        mock.restore();
      }
    },
  );

  // 7. TRANSACTION ROLLBACK

  await t.test(
    "[AC-027-20] Subtask INSERT failure triggers rollback",
    async () => {
      const mock = mockDatabase({
        failSubtaskInsert: true,
      });

      try {
        await assert.rejects(
          () =>
            confirmAiDraftForUser(
              hostId,
              groupId,
              createValidDraft(),
            ),
          /Simulated subtask INSERT failure/,
        );

        assert.equal(mock.connectCalls, 1);
        assert.equal(mock.taskInserts, 1);
        assert.equal(mock.subtaskInserts, 1);

        assert.ok(mock.queries.includes("begin"));
        assert.ok(mock.queries.includes("rollback"));
        assert.ok(!mock.queries.includes("commit"));

        assert.equal(mock.releaseCalls, 1);
      } finally {
        mock.restore();
      }
    },
  );
});
