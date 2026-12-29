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
  buckets.set(hostId, { creditMs: available - refillMs, at: now });
}

setInterval(() => {
  const cutoff = Date.now() - capacity * refillMs;
  for (const [id, bucket] of buckets) if (bucket.at <= cutoff) buckets.delete(id);
}, 60000).unref();
