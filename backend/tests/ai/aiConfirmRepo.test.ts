/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";

import { pool } from "../../src/config/db";
import { AppError } from "../../src/utils/AppError";
import { insertConfirmedAiDraft } from "../../src/repo/aiConfirmRepo";

// 1. TEST DATA

const groupId = randomUUID();
const hostId = randomUUID();
const workerId = randomUUID();
const outsiderId = randomUUID();

type ConfirmDraft =
  Parameters<typeof insertConfirmedAiDraft>[2];

function createDraft(
  taskCount = 2,
  assigneeId: string | null = workerId,
): ConfirmDraft {
  return {
    tasks: Array.from(
      { length: taskCount },
      (_, index) => ({
        title: `Task ${index + 1}`,
        description: null,
        deadline: "2026-12-11T23:59:00+07:00",
        assigneeId,
        subtasks:
          index === 0
            ? [
                { title: "Subtask A" },
                { title: "Subtask B" },
              ]
            : [{ title: "Subtask C" }],
      }),
    ),
  };
}

// 2. DATABASE MOCK

interface MockOptions {
  role?: "HOST" | "WORKER" | null;
  allowedAssigneeIds?: string[];
  failTaskNumber?: number;
  failSubtaskNumber?: number;
}

interface QueryRecord {
  sql: string;
  params: unknown[];
}

function mockTransaction(options: MockOptions = {}) {
  const originalConnect = pool.connect;

  const queries: QueryRecord[] = [];
  const insertedTaskIds: string[] = [];

  let taskInserts = 0;
  let subtaskInserts = 0;
  let releases = 0;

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
        assert.deepEqual(params, [
          groupId,
          params[1],
        ]);

        const role =
          options.role === undefined
            ? "HOST"
            : options.role;

        return {
          rows: role ? [{ role }] : [],
          rowCount: role ? 1 : 0,
        };
      }

      if (
        sql.includes("from group_members gm") &&
        sql.includes("union")
      ) {
        const requestedIds = params[1] as string[];

        const allowedIds = new Set(
          options.allowedAssigneeIds ?? [
            hostId,
            workerId,
          ],
        );

        const rows = requestedIds
          .filter((id) => allowedIds.has(id))
          .map((id) => ({ id }));

        return {
          rows,
          rowCount: rows.length,
        };
      }

      if (sql.startsWith("insert into tasks")) {
        taskInserts++;

        if (
          taskInserts === options.failTaskNumber
        ) {
          throw new Error(
            "Simulated task INSERT failure",
          );
        }

        const id = randomUUID();
        insertedTaskIds.push(id);

        return {
          rows: [{ id }],
          rowCount: 1,
        };
      }

      if (sql.startsWith("insert into subtasks")) {
        subtaskInserts++;

        if (
          subtaskInserts === options.failSubtaskNumber
        ) {
          throw new Error(
            "Simulated subtask INSERT failure",
          );
        }

        return {
          rows: [],
          rowCount: 1,
        };
      }

      throw new Error(
        `Unexpected SQL query: ${sql}`,
      );
    },

    release() {
      releases++;
    },
  };

  (pool as any).connect = async () => client;

  return {
    queries,
    insertedTaskIds,

    get taskInserts() {
      return taskInserts;
    },

    get subtaskInserts() {
      return subtaskInserts;
    },

    get releases() {
      return releases;
    },

    restore() {
      pool.connect = originalConnect;
    },
  };
}

function countQueries(
  queries: QueryRecord[],
  prefix: string,
): number {
  return queries.filter(
    (query) => query.sql.startsWith(prefix),
  ).length;
}

// 3. TRANSACTION SUCCESS

test("[SUITE] AI Confirm Repository: transaction tests", async (t) => {
  await t.test(
    "[AC-027-15][AC-027-16] Host creates all tasks and subtasks in one transaction",
    async () => {
      const mock = mockTransaction();

      try {
        const result = await insertConfirmedAiDraft(
          hostId,
          groupId,
          createDraft(),
        );

        assert.equal(result.createdTasks, 2);
        assert.equal(result.createdSubtasks, 3);

        assert.deepEqual(
          result.taskIds,
          mock.insertedTaskIds,
        );

        assert.equal(mock.taskInserts, 2);
        assert.equal(mock.subtaskInserts, 3);
        assert.equal(mock.releases, 1);

        assert.equal(
          countQueries(mock.queries, "begin"),
          1,
        );

        assert.equal(
          countQueries(mock.queries, "commit"),
          1,
        );

        assert.equal(
          countQueries(mock.queries, "rollback"),
          0,
        );

        const taskQueries = mock.queries.filter(
          (query) =>
            query.sql.startsWith(
              "insert into tasks",
            ),
        );

        for (const query of taskQueries) {
          assert.match(
            query.sql,
            /'todo', null/,
          );

          assert.equal(query.params[0], groupId);
          assert.equal(query.params[1], workerId);
        }

        const subtaskQueries = mock.queries.filter(
          (query) =>
            query.sql.startsWith(
              "insert into subtasks",
            ),
        );

        assert.equal(
          subtaskQueries[0].params[0],
          mock.insertedTaskIds[0],
        );

        assert.equal(
          subtaskQueries[1].params[0],
          mock.insertedTaskIds[0],
        );

        assert.equal(
          subtaskQueries[2].params[0],
          mock.insertedTaskIds[1],
        );

        assert.equal(
          countQueries(
            mock.queries,
            "select gm.user_id",
          ),
          1,
        );
      } finally {
        mock.restore();
      }
    },
  );

  // 4. UNASSIGNED TASKS

  await t.test(
    "[AC-027-15] Host can create tasks without assignees",
    async () => {
      const mock = mockTransaction();

      try {
        const result = await insertConfirmedAiDraft(
          hostId,
          groupId,
          createDraft(1, null),
        );

        assert.equal(result.createdTasks, 1);
        assert.equal(result.createdSubtasks, 2);

        assert.equal(
          countQueries(
            mock.queries,
            "select gm.user_id",
          ),
          0,
        );

        const insert = mock.queries.find(
          (query) =>
            query.sql.startsWith(
              "insert into tasks",
            ),
        );

        assert.ok(insert);
        assert.equal(insert.params[1], null);

        assert.equal(
          countQueries(mock.queries, "commit"),
          1,
        );
      } finally {
        mock.restore();
      }
    },
  );

  // 5. WORKER PERMISSIONS

  await t.test(
    "[AC-027-19] Worker cannot confirm AI tasks",
    async () => {
      const mock = mockTransaction({
        role: "WORKER",
      });

      try {
        await assert.rejects(
          () =>
            insertConfirmedAiDraft(
              workerId,
              groupId,
              createDraft(),
            ),
          (error: unknown) =>
            error instanceof AppError &&
            error.status === 403,
        );

        assert.equal(mock.taskInserts, 0);
        assert.equal(mock.subtaskInserts, 0);

        assert.equal(
          countQueries(mock.queries, "rollback"),
          1,
        );

        assert.equal(
          countQueries(mock.queries, "commit"),
          0,
        );

        assert.equal(mock.releases, 1);
      } finally {
        mock.restore();
      }
    },
  );

  // 6. OUTSIDER PERMISSIONS

  await t.test(
    "[AC-027-19] Outsider cannot confirm AI tasks",
    async () => {
      const mock = mockTransaction({
        role: null,
      });

      try {
        await assert.rejects(
          () =>
            insertConfirmedAiDraft(
              outsiderId,
              groupId,
              createDraft(),
            ),
          (error: unknown) =>
            error instanceof AppError &&
            error.status === 404,
        );

        assert.equal(mock.taskInserts, 0);

        assert.equal(
          countQueries(mock.queries, "rollback"),
          1,
        );

        assert.equal(
          countQueries(mock.queries, "commit"),
          0,
        );
      } finally {
        mock.restore();
      }
    },
  );

  // 7. INVALID ASSIGNEE

  await t.test(
    "[AC-027-18] Invalid assignee rejects the entire draft",
    async () => {
      const mock = mockTransaction({
        allowedAssigneeIds: [hostId, workerId],
      });

      try {
        await assert.rejects(
          () =>
            insertConfirmedAiDraft(
              hostId,
              groupId,
              createDraft(2, outsiderId),
            ),
          (error: unknown) =>
            error instanceof AppError &&
            error.status === 400,
        );

        assert.equal(mock.taskInserts, 0);
        assert.equal(mock.subtaskInserts, 0);

        assert.equal(
          countQueries(mock.queries, "rollback"),
          1,
        );

        assert.equal(
          countQueries(mock.queries, "commit"),
          0,
        );
      } finally {
        mock.restore();
      }
    },
  );

  // 8. TASK INSERT FAILURE

  await t.test(
    "[AC-027-20] Task INSERT failure triggers rollback",
    async () => {
      const mock = mockTransaction({
        failTaskNumber: 2,
      });

      try {
        await assert.rejects(
          () =>
            insertConfirmedAiDraft(
              hostId,
              groupId,
              createDraft(),
            ),
          /Simulated task INSERT failure/,
        );

        assert.equal(mock.taskInserts, 2);

        assert.equal(
          countQueries(mock.queries, "rollback"),
          1,
        );

        assert.equal(
          countQueries(mock.queries, "commit"),
          0,
        );

        assert.equal(mock.releases, 1);
      } finally {
        mock.restore();
      }
    },
  );

  // 9. SUBTASK INSERT FAILURE

  await t.test(
    "[AC-027-20] Subtask INSERT failure triggers rollback",
    async () => {
      const mock = mockTransaction({
        failSubtaskNumber: 2,
      });

      try {
        await assert.rejects(
          () =>
            insertConfirmedAiDraft(
              hostId,
              groupId,
              createDraft(),
            ),
          /Simulated subtask INSERT failure/,
        );

        assert.equal(mock.taskInserts, 1);
        assert.equal(mock.subtaskInserts, 2);

        assert.equal(
          countQueries(mock.queries, "rollback"),
          1,
        );

        assert.equal(
          countQueries(mock.queries, "commit"),
          0,
        );

        assert.equal(mock.releases, 1);
      } finally {
        mock.restore();
      }
    },
  );
});
