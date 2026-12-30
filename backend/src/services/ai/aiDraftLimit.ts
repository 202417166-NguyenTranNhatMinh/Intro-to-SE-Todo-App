import { groupLimitReached, reserveGroupDraft } from "../../repo/aiUsageRepo";
import { AppError } from "../../utils/AppError";

const capacity = 3;
const refillMs = 20_000;
const buckets = new Map<string, { creditMs: number; at: number }>();

export function consumeDraftToken(hostId: string, now = Date.now()) {
  const bucket = buckets.get(hostId) ?? { creditMs: capacity * refillMs, at: now };
  const available = Math.min(capacity * refillMs, bucket.creditMs + Math.max(0, now - bucket.at));
  if (available < refillMs) {
    const retryAfter = Math.ceil((refillMs - available) / 1000);
    throw new AppError(429, "Too many AI draft requests.", { retryAfter });
  }
  const reservation = { creditMs: available - refillMs, at: now };
  buckets.set(hostId, reservation);
  return () => {
    const current = buckets.get(hostId);
    if (current) current.creditMs = Math.min(capacity * refillMs, current.creditMs + refillMs);
  };
}

function dailyLimitError() {
  const localMs = Date.now() + 7 * 3600_000;
  const retryAfter = Math.ceil((86_400_000 - localMs % 86_400_000) / 1000);
  return new AppError(429, "This team has used all 3 AI requests for today.", {
    retryAfter, limit: "daily",
  });
}

export async function consumeGroupDraft(hostId: string, groupId: string) {
  let refund: () => void;
  try {
    refund = consumeDraftToken(hostId);
  } catch (error) {
    // Prefer the longer wait when both limits apply.
    if (error instanceof AppError && error.status === 429 && await groupLimitReached(groupId)) {
      throw dailyLimitError();
    }
    throw error;
  }
  try {
    if (!await reserveGroupDraft(groupId)) throw dailyLimitError();
  } catch (error) {
    refund();
    throw error;
  }
}

setInterval(() => {
  const cutoff = Date.now() - capacity * refillMs;
  for (const [id, bucket] of buckets) if (bucket.at <= cutoff) buckets.delete(id);
}, 60000).unref();
