
// ==================================================
// Privacy Service
//
// BR-AI-06 / AC-027-22
//
// Redact email addresses and recognizable IDs
// before sending user-provided text to an LLM.
//
// This service does not call the LLM, log the
// original text, or modify the database.
// ==================================================

// ==================================================
// 1. PLACEHOLDERS
// ==================================================

const EMAIL_PLACEHOLDER = "[EMAIL]";
const ID_PLACEHOLDER = "[ID]";

// ==================================================
// 2. REGULAR EXPRESSIONS
// ==================================================

// Common email addresses, including addresses
// with dots, underscores and plus signs.
const EMAIL_PATTERN =
  /(?<![\p{L}\p{N}._%+-])[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}(?![\p{L}\p{N}.-])/giu;

// UUIDs commonly used for user IDs, group IDs,
// task IDs and other database identifiers.
const UUID_PATTERN =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;

// Vietnamese 9-digit CMND and 12-digit CCCD
// values written without separators.
const VIETNAMESE_ID_PATTERN =
  /(?<!\d)(?:\d{12}|\d{9})(?!\d)/g;

// IDs written in groups of three digits,
// for example: 001 234 567 890.
const GROUPED_VIETNAMESE_ID_PATTERN =
  /(?<!\d)\d{3}(?:[ .-]\d{3}){2,3}(?!\d)/g;

// Other alphanumeric identifiers are recognized
// when an explicit identifier label is present.
//
// Examples:
//   User ID: abc123
//   group_id=group_xyz
//   Task ID: TASK-001
//   Passport: B1234567
//   MSSV: 20240001
//
// The label remains visible; only the value
// is replaced.
const LABELED_ID_PATTERN =
  /(^|[^\p{L}\p{N}_])((?:user|group|member|task)[ _-]?id|id|cccd|cmnd|căn cước(?: công dân)?|mã(?: số)? định danh|mã(?: số)? nhân viên|mã(?: số)? sinh viên|mssv|passport|hộ chiếu)(\s*(?:[:=#]|là)\s*)([\p{L}\p{N}][\p{L}\p{N}._/-]{0,79})/gimu;

// ==================================================
// 3. REDACTION FUNCTIONS
// ==================================================

function redactEmails(text: string): string {
  return text.replace(
    EMAIL_PATTERN,
    EMAIL_PLACEHOLDER,
  );
}

function redactUuids(text: string): string {
  return text.replace(
    UUID_PATTERN,
    ID_PLACEHOLDER,
  );
}

function redactLabeledIds(text: string): string {
  return text.replace(
    LABELED_ID_PATTERN,
    (
      _match: string,
      prefix: string,
      label: string,
      separator: string,
    ): string => {
      return (
        prefix +
        label +
        separator +
        ID_PLACEHOLDER
      );
    },
  );
}

function redactNumericIds(text: string): string {
  return text
    .replace(
      GROUPED_VIETNAMESE_ID_PATTERN,
      ID_PLACEHOLDER,
    )
    .replace(
      VIETNAMESE_ID_PATTERN,
      ID_PLACEHOLDER,
    );
}

// ==================================================
// 4. PUBLIC SERVICE FUNCTION
// ==================================================

/**
 * Redacts recognizable email addresses and
 * identifiers from user-provided text.
 *
 * The function preserves the remaining text,
 * including Markdown structure, meeting dates
 * and deadline descriptions.
 *
 * No original sensitive values are stored.
 *
 * This is a rule-based redaction layer.
 * It cannot guarantee detection of every
 * possible identifier format.
 */
export function redactSensitiveInfo(
  text: string,
): string {
  let sanitized = redactEmails(text);

  sanitized = redactUuids(sanitized);

  sanitized = redactLabeledIds(sanitized);

  sanitized = redactNumericIds(sanitized);

  return sanitized;
}
