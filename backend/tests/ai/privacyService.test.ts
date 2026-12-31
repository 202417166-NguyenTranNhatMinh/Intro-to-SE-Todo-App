/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import { redactSensitiveInfo } from "../../src/services/ai/privacyService";

// ==================================================
// 1. EMAIL REDACTION
// ==================================================

test("[AC-027-22] Privacy: redact email addresses", () => {
  const input =
    "Liên hệ son.le+team@gmail.com hoặc ADMIN@EXAMPLE.COM";

  const result = redactSensitiveInfo(input);

  assert.equal(
    result,
    "Liên hệ [EMAIL] hoặc [EMAIL]",
  );
});

// ==================================================
// 2. VIETNAMESE ID REDACTION
// ==================================================

test("[AC-027-22] Privacy: redact CCCD and CMND", () => {
  const input = [
    "CCCD: 001234567890",
    "CMND: 123456789",
  ].join("\n");

  const result = redactSensitiveInfo(input);

  assert.equal(
    result,
    ["CCCD: [ID]", "CMND: [ID]"].join("\n"),
  );
});

// ==================================================
// 3. UUID REDACTION
// ==================================================

test("[AC-027-22] Privacy: redact UUID identifiers", () => {
  const input =
    "User ID: 935ba273-3bde-47cc-9a96-f2fa39f1e7d1";

  const result = redactSensitiveInfo(input);

  assert.equal(result, "User ID: [ID]");
});

// ==================================================
// 4. LABELED IDENTIFIERS
// ==================================================

test("[AC-027-22] Privacy: redact labeled identifiers", () => {
  const input = [
    "Task ID: TASK-001",
    "group_id=group_xyz",
    "MSSV: 20240001",
    "Passport: B1234567",
  ].join("\n");

  const result = redactSensitiveInfo(input);

  assert.equal(
    result,
    [
      "Task ID: [ID]",
      "group_id=[ID]",
      "MSSV: [ID]",
      "Passport: [ID]",
    ].join("\n"),
  );
});

// ==================================================
// 5. PRESERVE MEETING DATES AND DEADLINES
// ==================================================

test("[AC-027-22] Privacy: preserve dates and task content", () => {
  const input = [
    "# Biên bản họp ngày 01/12/2026",
    "",
    "- Hoàn thành báo cáo trước thứ Sáu tuần sau.",
    "- Thiết kế slide trước 15/12/2026.",
  ].join("\n");

  const result = redactSensitiveInfo(input);

  assert.equal(result, input);
});

// ==================================================
// 6. MIXED MARKDOWN DOCUMENT
// ==================================================

test("[AC-027-22] Privacy: redact personal data in Markdown", () => {
  const input = [
    "# Biên bản họp ngày 01/12/2026",
    "",
    "Email: nguyenvana@example.com",
    "CCCD: 001234567890",
    "",
    "## Công việc",
    "",
    "- Hoàn thành slide trước 15/12/2026.",
    "- Tổng hợp báo cáo trước thứ Sáu tuần sau.",
  ].join("\n");

  const expected = [
    "# Biên bản họp ngày 01/12/2026",
    "",
    "Email: [EMAIL]",
    "CCCD: [ID]",
    "",
    "## Công việc",
    "",
    "- Hoàn thành slide trước 15/12/2026.",
    "- Tổng hợp báo cáo trước thứ Sáu tuần sau.",
  ].join("\n");

  assert.equal(redactSensitiveInfo(input), expected);
});

// ==================================================
// 7. REPEATED REDACTION
// ==================================================

test("[AC-027-22] Privacy: repeated redaction is stable", () => {
  const input =
    "Email: user@example.com, CCCD: 001234567890";

  const first = redactSensitiveInfo(input);
  const second = redactSensitiveInfo(first);

  assert.equal(first, second);
});

// ==================================================
// 8. EMPTY INPUT
// ==================================================

test("[AC-027-22] Privacy: handle empty input", () => {
  assert.equal(redactSensitiveInfo(""), "");
});
