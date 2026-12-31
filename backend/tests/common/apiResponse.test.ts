import test from "node:test";
import assert from "node:assert/strict";
import app from "../../src/app";
import { Server } from "node:http";

async function withServer(run: (base: string) => Promise<void>) {
  const server: Server = await new Promise((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  try {
    const address = server.address();
    if (!address || typeof address === "string")
      throw new Error("No server address");
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

test("[TECH] API errors and no-content logout follow the response contract", async () => {
  await withServer(async (base) => {
    const unauthorized = await fetch(`${base}/api/tasks`);
    assert.equal(unauthorized.status, 401);
    assert.deepEqual(await unauthorized.json(), {
      status: 401,
      message: "Authentication required",
      data: null,
    });
    const missing = await fetch(`${base}/api/missing`);
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), {
      status: 404,
      message: "Endpoint not found",
      data: null,
    });
    const invalid = await fetch(`${base}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), {
      status: 400,
      message: "Invalid JSON body",
      data: null,
    });
    const logout = await fetch(`${base}/api/auth/logout`, { method: "POST" });
    assert.equal(logout.status, 204);
    assert.equal(await logout.text(), "");
  });
});
