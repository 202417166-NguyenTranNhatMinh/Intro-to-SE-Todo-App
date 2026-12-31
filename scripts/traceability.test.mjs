import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { analyze } from "./traceability.mjs";

function requirements(rows = [
  "| UC-001 | V1 | US-01 | BR-AUTH-01 | — | — |",
  "| UC-002 | V1 | US-02 | BR-AUTH-02 | — | — |",
]) {
  return "# Requirements Index\n\n| UC | Scope | US | BR | Feature / Use Case (generated) | AC (generated) |\n|---|---|---|---|---|---|\n" + rows.join("\n") + "\n";
}

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "pulseflow-traceability-"));
  // Only the uniquely created temporary fixture is deleted.
  t.after(() => {
    const resolved = path.resolve(root);
    assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()));
    assert.ok(path.basename(resolved).startsWith("pulseflow-traceability-"));
    fs.rmSync(resolved, { recursive: true, force: true });
  });
  const put = (name, content) => {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, "utf8");
  };
  put("README.md", "# Fixture\n");
  put("docs/testing/.keep", "");
  put("specs/requirements-index.md", requirements());
  put("specs/auth-feature/user-stories.md", "- **US-01** Sign in.\n- **US-02** Select a user name.\n");
  put("specs/auth-feature/use-cases.md", "# Use Cases\n\n## UC-001: Login\n\nLogin flow.\n\n## UC-002: User name\n\nSelect a name.\n");
  put("specs/auth-feature/business-rules.md", "# Rules\n\n## Business Rule Definitions\n\n### BR-AUTH-01\n\nRule.\n\n### BR-AUTH-02\n\nSecond rule.\n");
  put("specs/auth-feature/acceptance-criteria.md", "# ACs\n\n## UC-001: Login\n\n### AC-001-1\nBehavior.\n\n### AC-001-2: Failure\n\nAnother behavior.\n\n## UC-002: User name\n\n### AC-002-1: Success\n\nUser chooses a name.\n");
  // Files linked by the current project's coverage limitations note.
  put("backend/tests/auth/backendAuthE2e.test.ts", "");
  put("backend/tests/ai/documentServiceSmoke.ts", "");
  put("frontend/tests/e2e/personal-tasks.spec.ts", "");
  put("backend/tests/auth/sample.test.ts", [
    'test("[SUITE] login", async (t) => {',
    '  await t.test("[AC-001-1] works", () => {});',
    '  // [AC-001-2] assertion block',
    '  // TODO: AC-001-1 (not a mapping)',
    '});',
    "",
  ].join("\n"));
  put("frontend/tests/unit/sample.test.ts", [
    'describe("group", () => {',
    '  it.each([1, 2])("[AC-001-1] case %s", () => {});',
    '  it("[BR-AUTH-01] related rule", () => {});',
    '  it.skipIf(false)("[TECH] conditional test", () => {});',
    '  test(`[${choice ? "AC-001-1" : "AC-001-2"}] parameterized`, () => {});',
    '  test("[AC-001-2] failure", () => { test.fail(true, "known issue"); });',
    '});',
    "",
  ].join("\n"));
  return { root, put };
}

test("[TECH] generates only the two indexes deterministically", (t) => {
  const { root, put } = fixture(t);
  const first = analyze(root);
  assert.deepEqual(first.errors, []);
  const index = first.virtual.get("docs/testing/test-ac-index.md");
  assert.match(index, /## Authentication/);
  assert.match(index, /<a id="ac-001-1"><\/a>/);
  assert.match(index, /## Reverse index/);
  assert.match(index, /sample\.test\.ts#L2/);
  assert.match(index, /parameterized references/);
  assert.equal(first.rows.filter((r) => r.kind === "Test").length, 7);
  assert.equal(first.rows.filter((r) => r.kind === "Assertion comment").length, 1);
  assert.deepEqual([...first.virtual.keys()], ["specs/requirements-index.md", "docs/testing/test-ac-index.md"]);
  const requirementsIndex = first.virtual.get("specs/requirements-index.md");
  assert.match(requirementsIndex, /\[AC-001-1\]\(auth-feature\/acceptance-criteria\.md#ac-001-1\)/);
  assert.match(requirementsIndex, /\[US-01\]\(auth-feature\/user-stories\.md\)/);
  assert.match(index, /\[AC-001-1\]\(\.\.\/\.\.\/specs\/auth-feature\/acceptance-criteria\.md#ac-001-1\)/);
  assert.match(index.split("## Reverse index")[0], /sample\.test\.ts#L2/);
  assert.match(index.split("## Reverse index")[1], /sample\.test\.ts#L2[^|\n]+\| \[AC-001-1\]/);
  for (const [file, content] of first.virtual) put(file, content);
  const second = analyze(root);
  assert.deepEqual(second.errors, []);
  assert.deepEqual(second.virtual, first.virtual);
});

test("[TECH] updates relationships only in the authoritative index without rewriting definitions", (t) => {
  const { root, put } = fixture(t);
  const first = analyze(root);
  assert.deepEqual(first.errors, []);
  for (const [file, content] of first.virtual) put(file, content);
  const specFiles = ["user-stories.md", "use-cases.md", "business-rules.md", "acceptance-criteria.md"]
    .map((name) => path.join(root, "specs/auth-feature", name));
  const originals = specFiles.map((name) => fs.readFileSync(name, "utf8"));
  // A relationship changes here only.
  put("specs/requirements-index.md", requirements([
    "| UC-001 | V1 | US-01, US-02 | BR-AUTH-02 | — | — |",
    "| UC-002 | V1 | US-02 | BR-AUTH-01 | — | — |",
  ]));
  const second = analyze(root);
  assert.deepEqual(second.errors, []);
  assert.deepEqual(second.relations.get("UC-001").br, ["BR-AUTH-02"]);
  assert.deepEqual(second.relations.get("UC-002").br, ["BR-AUTH-01"]);
  assert.deepEqual(second.relations.get("UC-001").us, ["US-01", "US-02"]);
  assert.deepEqual([...second.virtual.keys()], ["specs/requirements-index.md", "docs/testing/test-ac-index.md"]);
  const mapping = second.virtual.get("specs/requirements-index.md");
  assert.match(mapping, /\[UC-001\][^\n]+\[BR-AUTH-02\]/);
  assert.match(mapping, /\[UC-002\][^\n]+\[BR-AUTH-01\]/);
  for (const [file, content] of second.virtual) put(file, content);
  assert.deepEqual(specFiles.map((name) => fs.readFileSync(name, "utf8")), originals);
});

test("[TECH] reports unknown requirement IDs, invalid index entries, unlabeled tests and broken links", (t) => {
  const { root, put } = fixture(t);
  put("README.md", "# Fixture\nUS-99 UC-999 BR-AUTH-99 AC-001-99\n[missing](does-not-exist.md)\n[bad anchor](specs/auth-feature/use-cases.md#missing)\n");
  put("specs/requirements-index.md", requirements([
    "| UC-001 | V1 | US-99, US-99 | BR-AUTH-01 | — | — |",
    "| UC-001 | V1 | US-01 | BR-AUTH-99 | — | — |",
  ]));
  put("frontend/tests/unit/unlabeled.test.ts", 'it("no label", () => {});\nit("[AC-999-1] invalid", () => {});\n');
  const { errors } = analyze(root);
  for (const id of ["US-99", "UC-999", "BR-AUTH-99", "AC-001-99", "AC-999-1"]) {
    assert.ok(errors.some((e) => e.includes("unknown requirement ID " + id)), errors.join("\n"));
  }
  assert.ok(errors.some((e) => e.includes("duplicate US reference")));
  assert.ok(errors.some((e) => e.includes("duplicate UC row")));
  assert.ok(errors.some((e) => e.includes("missing requirements-index row")));
  assert.ok(errors.some((e) => e.includes("test has no supported leading traceability label")));
  assert.ok(errors.some((e) => e.includes("broken link")));
  assert.ok(errors.some((e) => e.includes("missing anchor")));
});

test("[TECH] reports orphan rules and mismatched AC parent", (t) => {
  const { root, put } = fixture(t);
  put("specs/requirements-index.md", requirements([
    "| UC-001 | V1 | US-01 | — | — | — |",
    "| UC-002 | V1 | US-02 | BR-AUTH-02 | — | — |",
  ]));
  put("specs/auth-feature/acceptance-criteria.md", "## UC-001: Login\n\n### AC-002-1: Wrong parent\n\nBehavior.\n\n## UC-002: User name\n");
  const { errors } = analyze(root);
  assert.ok(errors.some((e) => e.includes("BR-AUTH-01: BR has no UC mapping")));
  assert.ok(errors.some((e) => e.includes("AC-002-1 must belong to UC-002")));
});

test("[TECH] rejects a second manually maintained relationship source", (t) => {
  const { root, put } = fixture(t);
  put("specs/use-case-index.md", "# Old index\n");
  put("specs/auth-feature/use-cases.md", "## UC-001: Login\n\n**Liên quan:** US-01\n\n## UC-002: User name\n");
  const { errors } = analyze(root);
  assert.ok(errors.some((e) => e.includes("use-case-index.md is superseded")));
  assert.ok(errors.some((e) => e.includes("manual relationship found")));
});

test("[TECH] rejects legacy generated relationship lines", (t) => {
  const { root, put } = fixture(t);
  put("specs/auth-feature/use-cases.md", "## UC-001: Login\n<!-- traceability:relationship -->\n## UC-002: User name\n");
  const { errors } = analyze(root);
  assert.ok(errors.some((e) => e.includes("keep mappings in the indexes")));
});
