import assert from "node:assert/strict";
import test from "node:test";

import { AppError } from "../../src/utils/AppError";
import { sendSuccess } from "../../src/utils/response";

test("[TECH] AppError factory methods preserve status and data", () => {
  assert.equal(AppError.badRequest().status, 400);
  assert.equal(AppError.unauthorized().status, 401);
  assert.equal(AppError.forbidden().status, 403);
  assert.equal(AppError.notFound().status, 404);
  assert.equal(AppError.conflict().status, 409);
  assert.equal(AppError.serviceUnavailable().status, 503);

  const error = new AppError(422, "Validation failed", { field: "title" });
  assert.equal(error.message, "Validation failed");
  assert.deepEqual(error.data, { field: "title" });
});

test("[TECH] sendSuccess returns the standard response envelope", () => {
  let statusCode = 0;
  let body: unknown;

  const response = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: unknown) {
      body = payload;
      return this;
    },
  };

  sendSuccess(
    response as never,
    { ok: true },
    "Created",
    201,
  );

  assert.equal(statusCode, 201);
  assert.deepEqual(body, {
    status: 201,
    message: "Created",
    data: { ok: true },
  });
});
