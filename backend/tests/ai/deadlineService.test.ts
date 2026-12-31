/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import { resolveAiDeadline } from "../../src/services/ai/deadlineService";

// 1. EXPLICIT DATES

test("[AC-027-10] Deadline: explicit Vietnamese date defaults to 23:59", () => {
  assert.equal(
    resolveAiDeadline("Trước 15/12/2026", null),
    "2026-12-15T23:59:00+07:00",
  );
});

test("[AC-027-10] Deadline: explicit ISO date defaults to 23:59", () => {
  assert.equal(
    resolveAiDeadline("2026-12-15", null),
    "2026-12-15T23:59:00+07:00",
  );
});

// 2. EXPLICIT TIMES

test("[AC-027-11] Deadline: preserve specific time with colon", () => {
  assert.equal(
    resolveAiDeadline("14:30 ngày 15/12/2026", null),
    "2026-12-15T14:30:00+07:00",
  );
});

test("[AC-027-11] Deadline: preserve Vietnamese hour notation", () => {
  assert.equal(
    resolveAiDeadline("Trước 14h ngày 15/12/2026", null),
    "2026-12-15T14:00:00+07:00",
  );
});

// 3. RELATIVE WEEKDAYS

test("[AC-027-8] Deadline: next Friday uses meeting date", () => {
  assert.equal(
    resolveAiDeadline(
      "thứ Sáu tuần sau",
      "2026-12-01",
    ),
    "2026-12-11T23:59:00+07:00",
  );
});

test("[AC-027-8] Deadline: current Friday uses meeting week", () => {
  assert.equal(
    resolveAiDeadline(
      "thứ Sáu tuần này",
      "2026-12-01",
    ),
    "2026-12-04T23:59:00+07:00",
  );
});

test("[AC-027-8] Deadline: next Sunday uses Monday-based week", () => {
  assert.equal(
    resolveAiDeadline(
      "chủ nhật tuần sau",
      "2026-12-01",
    ),
    "2026-12-13T23:59:00+07:00",
  );
});

test("[AC-027-8] Deadline: relative weekday can include a time", () => {
  assert.equal(
    resolveAiDeadline(
      "thứ 6 tuần sau lúc 14:30",
      "2026-12-01",
    ),
    "2026-12-11T14:30:00+07:00",
  );
});

// 4. MISSING OR INVALID DATES

test("[AC-027-9] Deadline: relative date without meeting date is null", () => {
  assert.equal(
    resolveAiDeadline("thứ Sáu tuần sau", null),
    null,
  );
});

test("[AC-027-12] Deadline: invalid calendar dates are null", () => {
  assert.equal(
    resolveAiDeadline("31/02/2026", null),
    null,
  );

  assert.equal(
    resolveAiDeadline("2026-13-15", null),
    null,
  );
});

test("[AC-027-10] Deadline: valid leap day is accepted", () => {
  assert.equal(
    resolveAiDeadline("29/02/2024", null),
    "2024-02-29T23:59:00+07:00",
  );
});

// 5. AMBIGUOUS INPUT

test("[AC-027-9] Deadline: multiple distinct dates are ambiguous", () => {
  assert.equal(
    resolveAiDeadline(
      "15/12/2026 hoặc 16/12/2026",
      null,
    ),
    null,
  );
});

test("[AC-027-9] Deadline: mixed absolute and relative dates are ambiguous", () => {
  assert.equal(
    resolveAiDeadline(
      "15/12/2026 hoặc thứ Sáu tuần sau",
      "2026-12-01",
    ),
    null,
  );
});

test("[AC-027-9] Deadline: multiple relative weekdays are ambiguous", () => {
  assert.equal(
    resolveAiDeadline(
      "thứ Sáu tuần sau hoặc chủ nhật tuần sau",
      "2026-12-01",
    ),
    null,
  );
});

// 6. INVALID TIMES

test("[AC-027-12] Deadline: invalid time must not become 23:59", () => {
  assert.equal(
    resolveAiDeadline("25:00 ngày 15/12/2026", null),
    null,
  );
});

// 7. UNSUPPORTED OR EMPTY INPUT

test("[AC-027-12] Deadline: unsupported expressions return null", () => {
  assert.equal(
    resolveAiDeadline("Khi nào rảnh", "2026-12-01"),
    null,
  );

  assert.equal(resolveAiDeadline("", "2026-12-01"), null);
  assert.equal(resolveAiDeadline(null, "2026-12-01"), null);
});
