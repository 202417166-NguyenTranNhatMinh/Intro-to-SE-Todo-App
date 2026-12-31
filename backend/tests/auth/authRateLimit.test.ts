import assert from "node:assert/strict";
import test from "node:test";
import app from "../../src/app";

test("[SUITE] Auth endpoint rate limits", async (t) => {
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve, reject) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
    listener.once("error", reject);
  });
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}/api/auth`;
    async function check(endpoint: string, limit: number) {
      for (let n = 0; n < limit; n++) {
        const response = await fetch(base + endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
        assert.equal(response.status, 400);
      }
      const blocked = await fetch(base + endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      assert.equal(blocked.status, 429);
    }
    await t.test("[AC-028-5] register has a separate ten-request limit", () => check("/register", 10));
    await t.test("[AC-035-3] verify-email has a separate ten-request limit", () => check("/verify-email", 10));
    await t.test("[AC-036-5] login has a separate ten-request limit", () => check("/login", 10));
    await t.test("[AC-029-5] forgot-password has a separate three-request limit", () => check("/forgot-password", 3));
    await t.test("[AC-037-5] reset-password has a separate ten-request limit", () => check("/reset-password", 10));
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
