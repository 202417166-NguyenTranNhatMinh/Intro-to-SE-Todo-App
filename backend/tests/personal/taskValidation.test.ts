import test from "node:test";
import assert from "node:assert/strict";
import {
  createTaskSchema,
  updateTaskSchema,
  updatePersonalViewSchema,
} from "../../src/contracts/task";
import { validate } from "../../src/utils/validate";

test("[AC-006-1] task defaults to NORMAL and valid subtasks", () => {
  const result = validate(createTaskSchema, {
    title: "  Write report  ",
    subtasks: [{ title: "Research" }],
  });
  assert.equal(result.title, "Write report");
  assert.equal(result.importance, "NORMAL");
  assert.equal(result.subtasks[0].status, "TODO");
});
test("[AC-006-2] empty titles and unknown fields are rejected", () => {
  assert.throws(() => validate(createTaskSchema, { title: "  " }), {
    status: 400,
  });
  assert.throws(
    () => validate(createTaskSchema, { title: "a", status: "DONE" }),
    { status: 400 },
  );
});
test("[TECH] deadline requires a valid date and an explicit timezone", () => {
  assert.equal(
    createTaskSchema.safeParse({
      title: "a",
      deadline: "2026-12-05T14:30:00+07:00",
    }).success,
    true,
  );
  for (const deadline of ["2026-12-05", "2026-12-05T14:30:00", "not-a-date"])
    assert.equal(
      createTaskSchema.safeParse({ title: "a", deadline }).success,
      false,
    );
});
test("[AC-006-2] PATCH rejects empty, system fields and invalid subtasks", () => {
  for (const value of [
    {},
    { createdAt: "2020" },
    { subtasks: [{ id: "bad", title: "x" }] },
  ])
    assert.equal(updateTaskSchema.safeParse(value).success, false);
  assert.equal(
    updateTaskSchema.safeParse({ status: "DONE", deadline: null, subtasks: [] })
      .success,
    true,
  );
});
test("[AC-010-4] personal view accepts only configured modes", () => {
  assert.equal(
    updatePersonalViewSchema.safeParse({ personalView: "TIME" }).success,
    true,
  );
  assert.equal(
    updatePersonalViewSchema.safeParse({ personalView: "OTHER" }).success,
    false,
  );
});

test("[AC-007-4] PATCH rejects whitespace-only task title and invalid deadline", () => {
  for (const input of [{ title: "   " }, { deadline: "not-a-date" }]) {
    assert.throws(() => validate(updateTaskSchema, input), { status: 400 });
  }
});
