// 1. CONSTANTS

const VIETNAM_OFFSET = "+07:00";

const WEEKDAY_MAP: Record<string, number> = {
  "2": 1,
  hai: 1,
  "3": 2,
  ba: 2,
  "4": 3,
  tư: 3,
  tu: 3,
  bốn: 3,
  bon: 3,
  "5": 4,
  năm: 4,
  nam: 4,
  "6": 5,
  sáu: 5,
  sau: 5,
  "7": 6,
  bảy: 6,
  bay: 6,
};

const DATE_PATTERN =
  /(?<!\d)(\d{1,2})\/(\d{1,2})\/(\d{4})(?!\d)/g;

const ISO_DATE_PATTERN =
  /(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/g;

const TIME_CANDIDATE_PATTERN =
  /(?<![\p{L}\p{N}])\d{1,2}(?::\d*|h\d*)(?::\d*)?(?![\p{L}\p{N}])/giu;

const VALID_TIME_PATTERN =
  /^(\d{1,2})(?::(\d{2})|h(\d{2})?)$/iu;

const RELATIVE_WEEKDAY_PATTERN =
  /(?:thứ\s*(hai|ba|tư|tu|bốn|bon|năm|nam|sáu|sau|bảy|bay|[2-7])|chủ\s*nhật)\s+tuần\s+(này|sau)/giu;

type DeadlineTime = {
  hour: number;
  minute: number;
};

// 2. DATE VALIDATION

function isValidDate(
  year: number,
  month: number,
  day: number,
): boolean {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1 ||
    year > 9999 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false;
  }

  const date = new Date(0);

  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() + 1 === month &&
    date.getUTCDate() === day
  );
}

function parseDate(
  value: string | null,
): Date | null {
  if (!value) {
    return null;
  }

  const match =
    /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (!isValidDate(year, month, day)) {
    return null;
  }

  const date = new Date(0);

  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);

  return date;
}

// 3. DEADLINE FORMATTING

function formatDeadline(
  date: Date,
  hour = 23,
  minute = 59,
): string {
  const year = String(
    date.getUTCFullYear(),
  ).padStart(4, "0");

  const month = String(
    date.getUTCMonth() + 1,
  ).padStart(2, "0");

  const day = String(
    date.getUTCDate(),
  ).padStart(2, "0");

  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");

  return (
    `${year}-${month}-${day}` +
    `T${hh}:${mm}:00${VIETNAM_OFFSET}`
  );
}

// 4. EXPLICIT DATE EXTRACTION

function extractExplicitDate(
  text: string,
): Date | null {
  const candidates: string[] = [];

  for (const match of text.matchAll(DATE_PATTERN)) {
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);

    if (!isValidDate(year, month, day)) {
      return null;
    }

    candidates.push(
      `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    );
  }

  for (const match of text.matchAll(ISO_DATE_PATTERN)) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    if (!isValidDate(year, month, day)) {
      return null;
    }

    candidates.push(
      `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    );
  }

  const uniqueDates = [...new Set(candidates)];

  if (uniqueDates.length !== 1) {
    return null;
  }

  return parseDate(uniqueDates[0]);
}

// 5. TIME EXTRACTION

function extractTime(
  text: string,
): DeadlineTime | null | undefined {
  const candidates = [
    ...text.matchAll(TIME_CANDIDATE_PATTERN),
  ];

  if (candidates.length === 0) {
    return undefined;
  }

  if (candidates.length !== 1) {
    return null;
  }

  const match = VALID_TIME_PATTERN.exec(
    candidates[0][0],
  );

  if (!match) {
    return null;
  }

  const hour = Number(match[1]);
  const minute = Number(
    match[2] ?? match[3] ?? "0",
  );

  if (
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  return { hour, minute };
}

// 6. RELATIVE WEEKDAY

function resolveRelativeWeekday(
  text: string,
  meetingDate: string | null,
): Date | null {
  const baseDate = parseDate(meetingDate);

  if (!baseDate) {
    return null;
  }

  const matches = [
    ...text.matchAll(RELATIVE_WEEKDAY_PATTERN),
  ];

  if (matches.length !== 1) {
    return null;
  }

  const match = matches[0];

  const weekday = match[1]
    ? WEEKDAY_MAP[match[1].toLowerCase()]
    : 0;

  if (weekday === undefined) {
    return null;
  }

  const weekReference = match[2].toLowerCase();

  const baseWeekday = baseDate.getUTCDay();
  const daysFromMonday = (baseWeekday + 6) % 7;

  const targetDaysFromMonday =
    (weekday + 6) % 7;

  const weekOffset =
    weekReference === "sau" ? 7 : 0;

  const daysToAdd =
    -daysFromMonday +
    targetDaysFromMonday +
    weekOffset;

  const result = new Date(baseDate);

  result.setUTCDate(
    result.getUTCDate() + daysToAdd,
  );

  return result;
}

// 7. PUBLIC SERVICE

export function resolveAiDeadline(
  deadlineText: string | null,
  meetingDate: string | null,
): string | null {
  if (
    typeof deadlineText !== "string" ||
    !deadlineText.trim()
  ) {
    return null;
  }

  const text = deadlineText
    .normalize("NFC")
    .trim()
    .toLowerCase();

  const absoluteDates = [
    ...text.matchAll(DATE_PATTERN),
    ...text.matchAll(ISO_DATE_PATTERN),
  ];

  const relativeDates = [
    ...text.matchAll(RELATIVE_WEEKDAY_PATTERN),
  ];

  if (
    absoluteDates.length > 0 &&
    relativeDates.length > 0
  ) {
    return null;
  }

  const date =
    absoluteDates.length > 0
      ? extractExplicitDate(text)
      : resolveRelativeWeekday(text, meetingDate);

  if (!date) {
    return null;
  }

  const time = extractTime(text);

  if (time === null) {
    return null;
  }

  if (time === undefined) {
    return formatDeadline(date);
  }

  return formatDeadline(
    date,
    time.hour,
    time.minute,
  );
}
