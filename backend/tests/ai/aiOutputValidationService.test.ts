/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import {
  normalizeRawAiDraft,
} from "../../src/services/ai/aiOutputValidationService";

// 1. VALID TASK DRAFT

test("[AC-027-23] AI Output: accept valid task draft", () => {
  const input = {
    meetingDate: "2026-12-01",
    tasks: [
      {
        title: "Hoàn thành báo cáo",
        description: "Báo cáo cuối kỳ",
        deadlineText: "thứ Sáu tuần sau",
        subtasks: [
          { title: "Tổng hợp số liệu" },
          { title: "Viết báo cáo" },
        ],
      },
    ],
  };

  assert.deepEqual(normalizeRawAiDraft(input), input);
});

// 2. NORMALIZE TEXT

test("[AC-027-23] AI Output: trim text and normalize optional fields", () => {
  const result = normalizeRawAiDraft({
    meetingDate: " 2026-12-01 ",
    tasks: [
      {
        title: "  Hoàn thành slide  ",
        description: "  ",
        deadlineText: " 15/12/2026 ",
        subtasks: [{ title: "  Thiết kế  " }],
      },
    ],
  });

  assert.deepEqual(result, {
    meetingDate: "2026-12-01",
    tasks: [
      {
        title: "Hoàn thành slide",
        description: null,
        deadlineText: "15/12/2026",
        subtasks: [{ title: "Thiết kế" }],
      },
    ],
  });
});

// 3. INVALID TASK TITLES

test("[AC-027-23] AI Output: discard tasks without valid titles", () => {
  const result = normalizeRawAiDraft({
    meetingDate: null,
    tasks: [
      { title: "", subtasks: [] },
      { title: "   ", subtasks: [] },
      { title: 123, subtasks: [] },
      { description: "Missing title" },
      null,
      "invalid",
      { title: "Task hợp lệ" },
    ],
  });

  assert.deepEqual(result.tasks, [
    {
      title: "Task hợp lệ",
      description: null,
      deadlineText: null,
      subtasks: [],
    },
  ]);
});

// 4. INVALID SUBTASKS

test("[AC-027-23] AI Output: discard invalid subtasks", () => {
  const result = normalizeRawAiDraft({
    meetingDate: null,
    tasks: [
      {
        title: "Hoàn thành báo cáo",
        subtasks: [
          { title: "Viết nội dung" },
          { title: "" },
          { title: "   " },
          { title: 123 },
          {},
          null,
          "invalid",
          { title: "Kiểm tra kết quả" },
        ],
      },
    ],
  });

  assert.deepEqual(result.tasks[0].subtasks, [
    { title: "Viết nội dung" },
    { title: "Kiểm tra kết quả" },
  ]);
});

// 5. FORBIDDEN AND UNKNOWN FIELDS

test("[AC-027-7][AC-027-23] AI Output: discard assignee, importance and unknown fields", () => {
  const result = normalizeRawAiDraft({
    meetingDate: null,
    groupId: "fake-group",
    tasks: [
      {
        title: "Hoàn thành slide",
        description: null,
        deadlineText: null,
        assigneeId: "fake-user",
        importance: "HIGH",
        priority: "URGENT",
        status: "DONE",
        subtasks: [
          {
            title: "Thiết kế",
            assigneeId: "fake-user",
            completed: true,
          },
        ],
      },
    ],
  });

  assert.deepEqual(result, {
    meetingDate: null,
    tasks: [
      {
        title: "Hoàn thành slide",
        description: null,
        deadlineText: null,
        subtasks: [{ title: "Thiết kế" }],
      },
    ],
  });
});

// 6. INVALID MEETING DATES

test("[AC-027-9] AI Output: normalize invalid meeting dates to null", () => {
  const invalidDates: unknown[] = [
    "2026-02-29",
    "2026-02-30",
    "2026-13-01",
    "2026-00-10",
    "01/12/2026",
    "tomorrow",
    "",
    123,
    undefined,
  ];

  for (const meetingDate of invalidDates) {
    const result = normalizeRawAiDraft({
      meetingDate,
      tasks: [],
    });

    assert.equal(result.meetingDate, null);
  }
});

// 7. VALID LEAP YEAR DATE

test("[AC-027-9] AI Output: accept valid leap year meeting date", () => {
  const result = normalizeRawAiDraft({
    meetingDate: "2024-02-29",
    tasks: [],
  });

  assert.equal(result.meetingDate, "2024-02-29");
});

// 8. INVALID TOP-LEVEL STRUCTURE

test("[AC-027-26] AI Output: reject invalid response structures", () => {
  const invalidInputs: unknown[] = [
    null,
    undefined,
    "invalid",
    123,
    [],
    { meetingDate: null },
    { meetingDate: null, tasks: null },
    { meetingDate: null, tasks: {} },
  ];

  for (const input of invalidInputs) {
    assert.throws(
      () => normalizeRawAiDraft(input),
      /AI returned an invalid task draft structure/,
    );
  }
});

// 9. EMPTY TASK LIST

test("[AC-027-25] AI Output: allow an empty task list", () => {
  assert.deepEqual(
    normalizeRawAiDraft({
      meetingDate: null,
      tasks: [],
    }),
    {
      meetingDate: null,
      tasks: [],
    },
  );
});

// 10. IMMUTABILITY

test("[TECH] AI Output: does not modify the original response", () => {
  const input = {
    meetingDate: "2026-12-01",
    tasks: [
      {
        title: "  Hoàn thành báo cáo  ",
        importance: "HIGH",
        subtasks: [{ title: "  Viết nội dung  " }],
      },
    ],
  };

  const original = structuredClone(input);

  const result = normalizeRawAiDraft(input);

  assert.deepEqual(input, original);
  assert.equal(result.tasks[0].title, "Hoàn thành báo cáo");

  assert.equal(
    Object.hasOwn(result.tasks[0], "importance"),
    false,
  );
});
