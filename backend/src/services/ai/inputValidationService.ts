import { AppError } from "../../utils/AppError";
import { redactSensitiveInfo } from "./privacyService";

// ==================================================
// 1. ERROR MESSAGES
// ==================================================

const ERRORS = {
  missing: "Text content is required.",
  invalid: "Text content must be a string.",
  empty: "Text content is empty or contains no readable text.",
};

// ==================================================
// 2. NORMALIZE INPUT TEXT
// ==================================================

function normalizeAiText(text: string): string {
  return text
    // Normalize Windows and legacy line endings.
    .replace(/\r\n?/g, "\n")

    // Remove byte-order marks.
    .replace(/\uFEFF/g, "")

    // Remove control characters except
    // normal line breaks and tabs.
    .replace(
      /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,
      "",
    )

    // Normalize Unicode characters while
    // preserving Vietnamese text.
    .normalize("NFC")

    // Remove unnecessary whitespace
    // at the beginning and end.
    .trim();
}

// ==================================================
// 3. VALIDATE INPUT
// ==================================================

export function validateAiInputText(
  input: unknown,
): string {
  if (input === undefined || input === null) {
    throw AppError.badRequest(ERRORS.missing);
  }

  if (typeof input !== "string") {
    throw AppError.badRequest(ERRORS.invalid);
  }

  const normalized = normalizeAiText(input);

  // Reject empty strings, whitespace-only
  // content and text containing no letters
  // or numbers.
  //
  // Unicode properties support Vietnamese.
  if (!/[\p{L}\p{N}]/u.test(normalized)) {
    throw AppError.badRequest(ERRORS.empty);
  }

  return normalized;
}

// ==================================================
// 4. PREPARE TEXT FOR LLM
// ==================================================

/**
 * Validates and sanitizes a source document
 * before sending its content to the LLM.
 *
 * Input can originate from:
 * - Pasted text
 * - Extracted PDF Markdown
 * - Extracted DOCX Markdown
 *
 * This function:
 * 1. Validates the input.
 * 2. Normalizes the text.
 * 3. Redacts recognizable email addresses
 *    and identifiers.
 *
 * It does not:
 * - Call the LLM.
 * - Save anything to the database.
 * - Log the original document.
 * - Resolve relative deadlines.
 */
export function prepareAiSourceText(
  input: unknown,
): string {
  const validated = validateAiInputText(input);

  return redactSensitiveInfo(validated);
}
