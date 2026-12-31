/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import {
  prepareAiSourceText,
  validateAiInputText,
} from "../../src/services/ai/inputValidationService";

// ==================================================
// 1. MISSING INPUT
// ==================================================

test("[AC-027-5] AI Input: reject missing input", () => {
  for (const input of [undefined, null]) {
    assert.throws(
      () => validateAiInputText(input),
      /Text content is required/,
    );
  }
});

// ==================================================
// 2. INVALID INPUT TYPES
// ==================================================

test("[AC-027-5] AI Input: reject non-string input", () => {
  const invalidInputs: unknown[] = [
    123,
    true,
    {},
    [],
  ];

  for (const input of invalidInputs) {
    assert.throws(
      () => validateAiInputText(input),
      /Text content must be a string/,
    );
  }
});

// ==================================================
// 3. EMPTY OR UNREADABLE TEXT
// ==================================================

test("[AC-027-5] AI Input: reject empty and unreadable text", () => {
  const invalidInputs = [
    "",
    "   ",
    "\t\n\r",
    "\u0000\u0007",
    "\uFEFF \r\n",
    "--- ### ???",
  ];

  for (const input of invalidInputs) {
    assert.throws(
      () => validateAiInputText(input),
      /Text content is empty/,
    );
  }
});

// ==================================================
// 4. NORMALIZE LINE ENDINGS AND CONTROL CHARACTERS
// ==================================================

test("[TECH] AI Input: normalize text formatting", () => {
  const input =
    "\uFEFF \r\n# Biên bản\r\n- Làm slide\u0000\rXong \n";

  const expected =
    "# Biên bản\n- Làm slide\nXong";

  assert.equal(
    validateAiInputText(input),
    expected,
  );
});

// ==================================================
// 5. NORMALIZE UNICODE
// ==================================================

test("[TECH] AI Input: normalize Vietnamese Unicode", () => {
  const input = "Ba\u0301o ca\u0301o";

  assert.equal(
    validateAiInputText(input),
    "Báo cáo",
  );
});

// ==================================================
// 6. PRESERVE MARKDOWN AND DEADLINES
// ==================================================

test("[TECH] AI Input: preserve Markdown and deadlines", () => {
  const input = [
    "# Biên bản họp ngày 01/12/2026",
    "",
    "## Công việc",
    "",
    "- Hoàn thành báo cáo trước thứ Sáu tuần sau.",
    "- Hoàn thành slide trước 15/12/2026.",
  ].join("\n");

  assert.equal(
    prepareAiSourceText(input),
    input,
  );
});

// ==================================================
// 7. REDACT SENSITIVE INFORMATION
// ==================================================

test("[AC-027-22] AI Input: redact emails and identifiers", () => {
  const input = [
    "# Biên bản họp",
    "",
    "Email: son@example.com",
    "CCCD: 001234567890",
    "Task ID: TASK-001",
    "User ID: 935ba273-3bde-47cc-9a96-f2fa39f1e7d1",
    "",
    "- Hoàn thành báo cáo trước 15/12/2026.",
  ].join("\n");

  const expected = [
    "# Biên bản họp",
    "",
    "Email: [EMAIL]",
    "CCCD: [ID]",
    "Task ID: [ID]",
    "User ID: [ID]",
    "",
    "- Hoàn thành báo cáo trước 15/12/2026.",
  ].join("\n");

  assert.equal(
    prepareAiSourceText(input),
    expected,
  );
});

// ==================================================
// 8. REDACTION MUST NOT MODIFY SOURCE
// ==================================================

test("[TECH] AI Input: preserve original source text", () => {
  const input = "Email: test@example.com";

  const result = prepareAiSourceText(input);

  assert.equal(input, "Email: test@example.com");
  assert.equal(result, "Email: [EMAIL]");
});

// ==================================================
// 9. REPEATED PROCESSING
// ==================================================

test("[TECH] AI Input: repeated processing is stable", () => {
  const input = [
    "Email: user@example.com",
    "CCCD: 001234567890",
    "Deadline: 15/12/2026",
  ].join("\n");

  const first = prepareAiSourceText(input);
  const second = prepareAiSourceText(first);

  assert.equal(first, second);
});

// ==================================================
// 10. VALID VIETNAMESE TASK CONTENT
// ==================================================

test("[AC-027-5] AI Input: accept Vietnamese task descriptions", () => {
  const input =
    "Hoàn thành báo cáo và chuẩn bị slide thuyết trình.";

  assert.equal(
    prepareAiSourceText(input),
    input,
  );
});
