import test from "node:test";
import assert from "node:assert/strict";
import { consumeDraftToken } from "../../src/services/ai/aiDraftLimit";

test("[AC-027-27] AI draft bucket refills continuously per host and caps at three", () => {
  const take = (ms: number) => consumeDraftToken("host", ms);
  for (let i = 0; i < 3; i++) take(0);
  assert.throws(() => take(0), { status: 429, data: { retryAfter: 20 } });
  consumeDraftToken("another", 0);
  assert.throws(() => take(19500), { status: 429, data: { retryAfter: 1 } });
  take(20000);
  assert.throws(() => take(20000), { status: 429 });
  for (let i = 0; i < 3; i++) take(150000);
  assert.throws(() => take(150000), { status: 429 });
});
