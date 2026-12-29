
import { AppError } from "../../utils/AppError";

// ==================================================
// 1. TYPES
// ==================================================


export interface ValidatedAiSubtask {
  title: string;
}

export interface ValidatedAiTask {
  title: string;
  description: string | null;
  deadlineText: string | null;
  subtasks: ValidatedAiSubtask[];
}

export interface ValidatedRawAiDraft {
  meetingDate: string | null;
  tasks: ValidatedAiTask[];
}

// ==================================================
// 2. ERROR MESSAGES
// ==================================================

const ERRORS = {
  invalid:
    "AI returned an invalid task draft structure.",
};

// ==================================================
// 3. TYPE GUARDS
// ==================================================

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

// ==================================================
// 4. STRING NORMALIZATION
// ==================================================

function normalizeRequiredText(
  value: unknown,
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();

  return normalized.length > 0
    ? normalized
    : null;
}

function normalizeOptionalText(
  value: unknown,
): string | null {
  return normalizeRequiredText(value);
}

// ==================================================
// 5. VALIDATE MEETING DATE
// ==================================================

function isLeapYear(year: number): boolean {
  return (
    year % 400 === 0 ||
    (year % 4 === 0 && year % 100 !== 0)
  );
}

function normalizeMeetingDate(
  value: unknown,
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const date = value.trim();

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
    date,
  );

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1 || month < 1 || month > 12) {
    return null;
  }

  const daysInMonth = [
    31,
    isLeapYear(year) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  if (day < 1 || day > daysInMonth[month - 1]) {
    return null;
  }

  return date;
}

// ==================================================
// 6. VALIDATE SUBTASKS
// ==================================================

function normalizeSubtasks(
  value: unknown,
): ValidatedAiSubtask[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const subtasks: ValidatedAiSubtask[] = [];

  for (const item of value) {
    if (!isRecord(item)) {
      continue;
    }

    const title = normalizeRequiredText(
      item.title,
    );

    // Ignore a subtask without a valid title.
    if (title === null) {
      continue;
    }

    // Rebuild the object using only permitted
    // fields. Unknown fields are discarded.
    subtasks.push({
      title,
    });
  }

  return subtasks;
}

// ==================================================
// 7. VALIDATE TASKS
// ==================================================

function normalizeTasks(
  value: unknown,
): ValidatedAiTask[] {
  if (!Array.isArray(value)) {
    throw AppError.serviceUnavailable(
      ERRORS.invalid,
    );
  }

  const tasks: ValidatedAiTask[] = [];

  for (const item of value) {
    if (!isRecord(item)) {
      continue;
    }

    const title = normalizeRequiredText(
      item.title,
    );

    // AC-027-23:
    // Discard tasks without a valid title.
    if (title === null) {
      continue;
    }

    const description = normalizeOptionalText(
      item.description,
    );

    const deadlineText = normalizeOptionalText(
      item.deadlineText,
    );

    const subtasks = normalizeSubtasks(
      item.subtasks,
    );


    tasks.push({
      title,
      description,
      deadlineText,
      subtasks,
    });
  }

  return tasks;
}

// ==================================================
// 8. PUBLIC SERVICE FUNCTION
// ==================================================


export function normalizeRawAiDraft(
  input: unknown,
): ValidatedRawAiDraft {
  if (!isRecord(input)) {
    throw AppError.serviceUnavailable(
      ERRORS.invalid,
    );
  }

  if (!Array.isArray(input.tasks)) {
    throw AppError.serviceUnavailable(
      ERRORS.invalid,
    );
  }

  const meetingDate = normalizeMeetingDate(
    input.meetingDate,
  );

  const tasks = normalizeTasks(
    input.tasks,
  );

  return {
    meetingDate,
    tasks,
  };
}
