
/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import jwt from "jsonwebtoken";

import app from "../src/app";
import { pool } from "../src/config/db";
import { env } from "../src/config/env";

// 1. TEST DATA

const groupId = randomUUID();
const hostId = randomUUID();
const workerId = randomUUID();
const outsiderId = randomUUID();

const AI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

const mockDraft = {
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

// 2. FILE HELPERS

async function readFixture(
  filename: string,
): Promise<Buffer> {
  const locations = [
    path.resolve(
      process.cwd(),
      "tests",
      "fixtures",
      filename,
    ),
    path.resolve(
      process.cwd(),
      "..",
      "..",
      filename,
    ),
  ];

  for (const location of locations) {
    if (existsSync(location)) {
      return readFile(location);
    }
  }

  throw new Error(
    `Missing test fixture: ${filename}`,
  );
}

function createFileForm(
  filename: string,
  content: Uint8Array,
  fieldName = "file",
): FormData {
  const form = new FormData();

  form.append(
    fieldName,
    new Blob([new Uint8Array(content)]),
    filename,
  );

  return form;
}

// 3. INTEGRATION TEST

test("AI File API: upload integration", async (t) => {
  const pdfBytes = await readFixture("ai-test.pdf");
  const docxBytes = await readFixture("ai-test.docx");
  const scanOnlyPdf = await readFixture("ai-scan-only.pdf");
  const encryptedPdf = await readFixture("ai-password-protected.pdf");
  const emptyDocx = await readFixture("ai-empty.docx");

  const originalQuery = pool.query;
  const originalFetch = globalThis.fetch;

  const originalProvider = process.env.AI_PROVIDER;
  const originalKey = process.env.AI_API_KEY;
  const originalModel = process.env.AI_MODEL;

  let server: ReturnType<typeof app.listen> | undefined;
  let baseUrl = "";
  let aiCalls = 0;
  let lastSourceText = "";

  process.env.AI_PROVIDER = "gemini";
  process.env.AI_API_KEY = "mock-api-key";
  process.env.AI_MODEL = "mock-model";

  // 4. MOCK DATABASE

  (pool as any).query = async (
    query: unknown,
    values?: unknown[],
  ) => {
    const sql = String(query)
      .replace(/\s+/g, " ")
      .toLowerCase();

    if (sql.includes("from users")) {
      const userId = values?.[0];

      return {
        rows: [
          {
            id: userId,
            username: "test_user",
          },
        ],
        rowCount: 1,
      };
    }

    if (sql.includes("from group_ai_usage")) return { rows: [] };
    if (sql.includes("insert into group_ai_usage")) return { rows: [{ calls: 1 }] };
    if (sql.includes("from groups g")) {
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

    throw new Error(
      `Unexpected database query: ${sql}`,
    );
  };

  // 5. MOCK LLM

  globalThis.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assert.equal(String(input), AI_ENDPOINT);

    aiCalls++;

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

    lastSourceText = source.sourceDocument;

    return Response.json({
      choices: [
        {
          finish_reason: "stop",
          message: {
            role: "assistant",
            content: JSON.stringify(mockDraft),
          },
        },
      ],
    });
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

  function sendUpload(
    userId: string | null,
    form: FormData,
  ): Promise<Response> {
    const headers: Record<string, string> = {};

    if (userId !== null) {
      headers.Cookie = sessionCookie(userId);
    }

    return originalFetch(
      `${baseUrl}/api/groups/${groupId}/ai/draft/file`,
      {
        method: "POST",
        headers,
        body: form,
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

    await t.test("AC-027-6: reject unauthenticated upload before processing", async () => {
      const before = aiCalls;

      const response = await sendUpload(
        null,
        createFileForm("ai-test.pdf", pdfBytes),
      );

      assert.equal(response.status, 401);
      assert.equal(aiCalls, before);
    });

    // 8. WORKER PERMISSIONS

    await t.test("AC-027-6: reject Worker before processing file", async () => {
      const before = aiCalls;

      const response = await sendUpload(
        workerId,
        createFileForm("ai-test.pdf", pdfBytes),
      );

      assert.equal(response.status, 403);
      assert.equal(aiCalls, before);
    });

    // 9. OUTSIDER PERMISSIONS

    await t.test("AC-027-6: reject outsider before processing file", async () => {
      const before = aiCalls;

      const response = await sendUpload(
        outsiderId,
        createFileForm("ai-test.pdf", pdfBytes),
      );

      assert.equal(response.status, 404);
      assert.equal(aiCalls, before);
    });

    await t.test("AC-027-6: reject Worker before validating malformed PDF", async () => {
      const before = aiCalls;
      const response = await sendUpload(
        workerId,
        createFileForm("corrupted.pdf", new TextEncoder().encode("not a real PDF")),
      );
      assert.equal(response.status, 403);
      assert.equal(aiCalls, before);
    });

    await t.test("AC-027-6: reject outsider before validating malformed PDF", async () => {
      const before = aiCalls;
      const response = await sendUpload(
        outsiderId,
        createFileForm("corrupted.pdf", new TextEncoder().encode("not a real PDF")),
      );
      assert.equal(response.status, 404);
      assert.equal(aiCalls, before);
    });

    // 10. MISSING FILE

    await t.test("AC-027-2: reject upload without file", async () => {
      const before = aiCalls;

      const response = await sendUpload(
        hostId,
        new FormData(),
      );

      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
    });

    // 11. UNSUPPORTED EXTENSION

    await t.test("AC-027-3: reject XLSX without calling LLM", async () => {
      const before = aiCalls;

      const response = await sendUpload(
        hostId,
        createFileForm(
          "data.xlsx",
          new TextEncoder().encode("invalid"),
        ),
      );

      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
    });
    await t.test("AC-027-3: reject files over 20 MiB without calling LLM", async () => {
      const before = aiCalls;
      const oversizedFile = Buffer.alloc(20 * 1024 * 1024 + 1);

      const response = await sendUpload(
        hostId,
        createFileForm("oversized.pdf", oversizedFile),
  );

  assert.equal(response.status, 413);
  assert.equal(aiCalls, before);

  const body = (await response.json()) as { message: string };
  assert.match(body.message, /too large/i);
});
    await t.test("AC-027-4: reject zero-byte PDF without calling LLM", async () => {
      const before = aiCalls;
      const response = await sendUpload(
        hostId,
        createFileForm("empty.pdf", Buffer.alloc(0)),
      );
      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
      const body = (await response.json()) as { message: string };
      assert.match(body.message, /empty|readable text/i);
    });

    await t.test("AC-027-4: reject zero-byte DOCX without calling LLM", async () => {
      const before = aiCalls;
      const response = await sendUpload(
        hostId,
        createFileForm("empty.docx", Buffer.alloc(0)),
      );
      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
      const body = (await response.json()) as { message: string };
      assert.match(body.message, /empty|readable text/i);
    });

    await t.test("AC-027-4: reject image-only scanned PDF without calling LLM", async () => {
      const before = aiCalls;
      const response = await sendUpload(
        hostId,
        createFileForm("ai-scan-only.pdf", scanOnlyPdf),
      );
      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
      const body = (await response.json()) as { message: string };
      assert.match(body.message, /readable text|scanned|cannot read/i);
    });

    await t.test("AC-027-4: reject password-protected PDF without calling LLM", async () => {
      const before = aiCalls;
      const response = await sendUpload(
        hostId,
        createFileForm("ai-password-protected.pdf", encryptedPdf),
      );
      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
      const body = (await response.json()) as { message: string };
      assert.match(body.message, /password|cannot read/i);
    });

    await t.test("AC-027-4: reject DOCX with no readable text without calling LLM", async () => {
      const before = aiCalls;
      const response = await sendUpload(
        hostId,
        createFileForm("ai-empty.docx", emptyDocx),
      );
      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
      const body = (await response.json()) as { message: string };
      assert.match(body.message, /empty|readable text/i);
    });

    // 12. INVALID PDF

    await t.test("AC-027-4: reject corrupted PDF without calling LLM", async () => {
      const before = aiCalls;

      const response = await sendUpload(
        hostId,
        createFileForm(
          "corrupted.pdf",
          new TextEncoder().encode("not a real PDF"),
        ),
      );

      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
    });

    // 13. INVALID DOCX

    await t.test("AC-027-4: reject corrupted DOCX without calling LLM", async () => {
      const before = aiCalls;

      const response = await sendUpload(
        hostId,
        createFileForm(
          "corrupted.docx",
          new TextEncoder().encode("not a real DOCX"),
        ),
      );

      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
    });

    // 14. INVALID FORM FIELD

    await t.test("AC-027-2: reject unexpected upload field", async () => {
      const before = aiCalls;

      const response = await sendUpload(
        hostId,
        createFileForm(
          "ai-test.pdf",
          pdfBytes,
          "document",
        ),
      );

      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
    });

    // 15. MULTIPLE FILES

    await t.test("AC-027-2: reject multiple uploaded files", async () => {
      const before = aiCalls;

      const form = createFileForm(
        "ai-test.pdf",
        pdfBytes,
      );

      form.append(
        "file",
        new Blob([new Uint8Array(docxBytes)]),
        "ai-test.docx",
      );

      const response = await sendUpload(hostId, form);

      assert.equal(response.status, 400);
      assert.equal(aiCalls, before);
    });

    // 16. VALID PDF

    await t.test("AC-027-2: Host generates text-only draft from PDF", async () => {
      const before = aiCalls;

      const response = await sendUpload(
        hostId,
        createFileForm("ai-test.pdf", pdfBytes),
      );

      assert.equal(response.status, 200);
      assert.equal(aiCalls, before + 1);

      const body = (await response.json()) as {
        data: {
          tasks: {
            title: string;
            deadline: string | null;
          }[];
        };
      };

      assert.equal(body.data.tasks.length, 1);
      assert.equal(body.data.tasks[0].title, "Hoàn thành báo cáo");

      assert.equal(
        body.data.tasks[0].deadline,
        "2026-12-11T23:59:00+07:00",
      );

      assert.match(
        lastSourceText,
        /báo cáo|slide|công việc/i,
      );

      assert.doesNotMatch(
        lastSourceText,
        /%PDF-|PK\x03\x04/,
      );
    });

    // 17. VALID DOCX

    await t.test("AC-027-2: Host generates text-only draft from DOCX", async () => {
      const before = aiCalls;

      const response = await sendUpload(
        hostId,
        createFileForm("ai-test.docx", docxBytes),
      );

      assert.equal(response.status, 200);
      assert.equal(aiCalls, before + 1);

      const body = (await response.json()) as {
        data: {
          tasks: { title: string }[];
        };
      };

      assert.equal(body.data.tasks.length, 1);

      assert.match(
        lastSourceText,
        /báo cáo|slide|công việc/i,
      );

      assert.doesNotMatch(
        lastSourceText,
        /%PDF-|PK\x03\x04/,
      );
    });
  } finally {
    // 18. CLEANUP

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
