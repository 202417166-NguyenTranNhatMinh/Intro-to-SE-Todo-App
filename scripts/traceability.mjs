import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const requireFrontend = createRequire(path.join(projectRoot, "frontend/package.json"));
const indexFile = "docs/testing/test-ac-index.md";
const requirementsFile = "specs/requirements-index.md";
const idPattern = /\b(?:US-\d+|UC-\d+|BR-[A-Z]+-\d+|AC-\d+-\d+(?:-G)?)\b/g;
const featureNames = {
  "auth-feature": "Authentication",
  "personal-feature": "Personal Tasks & Calendar",
  "group-feature": "Groups & Collaboration",
  "ai-feature": "AI Task Suggestion",
  "workspace-feature": "Workspace",
};

const ids = (text) => [...new Set(text.match(idPattern) ?? [])];
const ofType = (text, type) => ids(text).filter((id) => id.startsWith(type + "-"));
const slash = (p) => p.split(path.sep).join("/");
const lines = (text) => text.replace(/\r\n/g, "\n").split("\n");
const read = (root, file) => fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
const slug = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\p{M}_\s-]/gu, "").replace(/ /g, "-");
const md = (s) => String(s).replace(/\|/g, "\\|").replace(/\r?\n/g, " ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rel = (from, to) => slash(path.relative(path.dirname(from), to));

function walk(root, folder, predicate) {
  const result = [];
  for (const entry of fs.readdirSync(path.join(root, folder), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.isSymbolicLink()) continue;
    const file = slash(path.join(folder, entry.name));
    if (entry.isDirectory()) result.push(...walk(root, file, predicate));
    else if (predicate(file)) result.push(file);
  }
  return result;
}

function definition(store, id, file, line, heading, errors, additional = {}) {
  if (store.has(id)) {
    const prev = store.get(id);
    errors.push(`${file}:${line}: duplicate definition ${id} (also ${prev.file}:${prev.line})`);
    return;
  }
  store.set(id, { id, file, line, heading, anchor: slug(heading), ...additional });
}

function collectSpecs(root, specFiles, errors) {
  const definitions = new Map();
  const ucAcSections = new Set();
  for (const file of specFiles) {
    const name = path.basename(file);
    const feature = file.split("/")[1];
    const text = read(root, file);
    let uc = null;
    for (const [i, line] of lines(text).entries()) {
      const n = i + 1;
      if (name === "user-stories.md") {
        const m = line.match(/^- \*\*(US-\d+)\*\*\s*(.*)$/);
        if (m) {
          definition(definitions, m[1], file, n, m[1], errors, { feature, title: m[2] });
          if (/\*\(UC-\d+[^)]*\)\*$/.test(m[2])) errors.push(file + ":" + n + ": move manual US/UC relationship to requirements-index.md");
        }
      }
      const section = line.match(/^## (UC-\d+):\s*(.*)$/);
      if (section) {
        uc = section[1];
        if (name === "use-cases.md") definition(definitions, uc, file, n, line.slice(3), errors, { feature, title: section[2] });
        if (name === "acceptance-criteria.md") {
          if (ucAcSections.has(uc)) errors.push(file + ":" + n + ": duplicate AC section " + uc);
          ucAcSections.add(uc);
        }
        if (name === "business-rules.md" || name === "task-business-rules.md") {
          errors.push(file + ":" + n + ": define BRs independently of manual UC sections; relationships belong in requirements-index.md");
        }
      }
      if (line.includes("<!-- traceability:relationship -->") || line.includes("<!-- traceability:generated -->") || (
        (name === "use-cases.md" && /^\*\*Liên quan:\*\*/.test(line)) ||
        (["business-rules.md", "task-business-rules.md"].includes(name) && /^\*\*(?:Use Cases|Business Rules) liên quan:\*\*/.test(line))
      )) errors.push(file + ":" + n + ": manual relationship found; keep mappings in the indexes instead");
      if (name === "business-rules.md" || name === "task-business-rules.md") {
        const m = line.match(/^### (BR-[A-Z]+-\d+)(?:\s|:|$)/);
        if (m) definition(definitions, m[1], file, n, line.slice(4), errors, { feature });
      }
      if (name === "acceptance-criteria.md") {
        const m = line.match(/^### (AC-\d+-\d+(?:-G)?)(?:\s|:|$)/);
        if (m) {
          const expected = "UC-" + m[1].split("-")[1];
          if (uc !== expected) errors.push(file + ":" + n + ": " + m[1] + " must belong to " + expected + ", not " + uc);
          definition(definitions, m[1], file, n, line.slice(4), errors, {
            uc: expected, feature, title: line.slice(4 + m[1].length).replace(/^:\s*/, "").trim(),
            future: /Future/i.test(line), proposed: /đề xuất/i.test(line),
          });
        }
      }
    }
  }
  for (const def of definitions.values()) {
    if (def.id.startsWith("UC-") && !ucAcSections.has(def.id)) errors.push(def.id + ": missing acceptance-criteria section");
    if (def.id.startsWith("AC-")) {
      const parent = definitions.get(def.uc);
      if (!parent || parent.feature !== def.feature) errors.push(def.file + ":" + def.line + ": invalid parent UC for " + def.id);
    }
  }
  for (const uc of ucAcSections) if (!definitions.has(uc)) errors.push(uc + ": referenced UC not defined");
  return definitions;
}

// The editable cells accept plain IDs or links produced by the generator.
// Ignore only link destinations and the generated UC anchor, not arbitrary text.
function cellIds(cell, type, source, errors) {
  const cleaned = cell.replace(/<a id="uc-\d+"><\/a>/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();
  if (cleaned === "—" || cleaned === "-") return [];
  const values = cleaned.split(",").map((v) => v.trim());
  const pattern = type === "BR" ? /^BR-[A-Z]+-\d+$/ : new RegExp("^" + type + "-\\d+$");
  for (const value of values) if (!pattern.test(value)) errors.push(source + ": invalid " + type + " ID cell: " + value);
  if (new Set(values).size !== values.length) errors.push(source + ": duplicate " + type + " reference");
  return [...new Set(values)];
}

function collectRequirementsIndex(root, definitions, errors) {
  const file = requirementsFile;
  if (!fs.existsSync(path.join(root, file))) {
    errors.push(file + ": missing authoritative requirements index");
    return { relations: new Map(), intro: "" };
  }
  const text = read(root, file);
  const all = lines(text);
  const start = all.findIndex((line) => /^\|\s*UC\s*\|\s*Scope\s*\|\s*US\s*\|\s*BR\s*\|/.test(line));
  const relations = new Map();
  if (start < 0 || !/^\|(?:\s*:?-+:?\s*\|)+$/.test(all[start + 1] ?? "")) {
    errors.push(file + ": expected UC | Scope | US | BR | Feature / Use Case (generated) | AC (generated) table");
    return { relations, intro: "" };
  }
  for (const [i, line] of all.slice(start + 2).entries()) {
    if (!line.trim()) continue;
    const source = file + ":" + (start + i + 3);
    if (!line.startsWith("|") || !line.endsWith("|")) {
      errors.push(source + ": expected requirements index table row");
      continue;
    }
    const cells = line.slice(1, -1).split("|").map((s) => s.trim());
    if (cells.length !== 6) {
      errors.push(source + ": expected six columns");
      continue;
    }
    const ucs = cellIds(cells[0], "UC", source, errors);
    if (ucs.length !== 1) { errors.push(source + ": expected exactly one UC"); continue; }
    const [uc] = ucs;
    if (relations.has(uc)) { errors.push(source + ": duplicate UC row " + uc); continue; }
    const scope = cells[1];
    if (!["V1", "Future"].includes(scope)) errors.push(source + ": scope must be V1 or Future");
    const us = cellIds(cells[2], "US", source, errors);
    const br = cellIds(cells[3], "BR", source, errors);
    if (!us.length) errors.push(source + ": " + uc + " has no US mapping");
    for (const id of [uc, ...us, ...br]) if (!definitions.has(id)) errors.push(source + ": unknown requirement ID " + id);
    relations.set(uc, { uc, scope, us, br });
    const def = definitions.get(uc);
    if (def) def.future = scope === "Future";
  }
  for (const def of definitions.values()) {
    if (def.id.startsWith("UC-") && !relations.has(def.id)) errors.push(def.id + ": missing requirements-index row");
    if (def.id.startsWith("US-") && ![...relations.values()].some((r) => r.us.includes(def.id))) errors.push(def.id + ": US has no UC mapping in requirements index");
    if (def.id.startsWith("BR-") && ![...relations.values()].some((r) => r.br.includes(def.id))) errors.push(def.id + ": BR has no UC mapping in requirements index");
  }
  return { relations, intro: all.slice(0, start).join("\n").trimEnd() };
}

function linksFor(ids, definitions, from) {
  return ids.map((id) => definitions.has(id) ? specLink(definitions.get(id), from) : id).join(", ") || "—";
}

function buildRequirementsIndex(definitions, relations, intro) {
  const out = [intro, "", "| UC | Scope | US | BR | Feature / Use Case (generated) | AC (generated) |", "|---|---|---|---|---|---|"];
  for (const row of [...relations.values()].sort((a, b) => a.uc.localeCompare(b.uc))) {
    const uc = definitions.get(row.uc);
    const ac = [...definitions.values()].filter((d) => d.id.startsWith("AC-") && d.uc === row.uc).map((d) => d.id);
    const title = uc ? md((featureNames[uc.feature] ?? uc.feature) + " — " + uc.title) : "—";
    out.push("| <a id=\"" + row.uc.toLowerCase() + "\"></a>" + linksFor([row.uc], definitions, requirementsFile) + " | " + row.scope
      + " | " + linksFor(row.us, definitions, requirementsFile) + " | " + linksFor(row.br, definitions, requirementsFile)
      + " | " + title + " | " + linksFor(ac, definitions, requirementsFile) + " |");
  }
  return out.join("\n") + "\n";
}

function readTypescript() {
  try {
    return requireFrontend("typescript");
  } catch {
    throw new Error("TypeScript is required from the frontend's existing devDependencies. Run npm ci in frontend first.");
  }
}

function testFiles(root) {
  return ["backend/tests", "frontend/tests"].flatMap((folder) =>
    walk(root, folder, (file) => /(?:\.test|\.spec|\.integration)\.[cm]?[jt]sx?$/.test(file)));
}

// Match normal declarations, node:test subtests, Playwright/Vitest
// modifiers, and test.each(...)(...). Do not count describe/setup hooks.
function testCall(ts, expression) {
  if (ts.isIdentifier(expression)) return ["test", "it"].includes(expression.text) ? { mode: "test" } : null;
  if (ts.isCallExpression(expression)) {
    const inner = testCall(ts, expression.expression);
    return ["each", "factory"].includes(inner?.mode) ? { mode: "test" } : null;
  }
  if (ts.isTaggedTemplateExpression(expression)) {
    const inner = testCall(ts, expression.tag);
    return inner?.mode === "each" ? { mode: "test" } : null;
  }
  if (!ts.isPropertyAccessExpression(expression)) return null;
  const name = expression.name.text;
  if (name === "test" && ts.isIdentifier(expression.expression) && expression.expression.text === "t") return { mode: "test" };
  const owner = testCall(ts, expression.expression);
  if (!owner) return null;
  if (name === "each") return { mode: "each" };
  if (["skipIf", "runIf"].includes(name)) return { mode: "factory" };
  if (["only", "skip", "todo", "concurrent", "serial", "sequential", "fails", "fail", "fixme"].includes(name)) return { mode: ["skip", "fail", "fixme"].includes(name) ? "conditional" : "test" };
  return null;
}

function titleOf(ts, node, source) {
  if (!node) return null;
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isTemplateExpression(node)) return node.getText(source).slice(1, -1);
  return null;
}

function titleTags(title) {
  const tagPrefix = title.match(/^(?:\s*\[[^\]]+\])+/)?.[0] ?? "";
  if (!tagPrefix) return null;
  const codes = ids(tagPrefix);
  const categories = [...tagPrefix.matchAll(/\[(TECH|SUITE)\]/g)].map((m) => m[1]);
  // The parameterized invitation test embeds two literal AC IDs in a
  // template expression. Record both possible references, not one arbitrary branch.
  const raw = [...tagPrefix.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
  const invalid = raw.filter((v) => !/^(?:AC-\d+-\d+(?:-G)?|UC-\d+|BR-[A-Z]+-\d+|TECH|SUITE)$/.test(v) &&
    !(v.startsWith("${") && ids(v).length > 0));
  if (invalid.length || (!codes.length && !categories.length)) return null;
  return { tags: [...codes, ...new Set(categories)], title: title.slice(tagPrefix.length).trim(), dynamic: tagPrefix.includes("${") };
}

export function collectTests(root, errors) {
  const ts = readTypescript();
  const rows = [];
  const files = testFiles(root);
  for (const file of files) {
    const text = read(root, file);
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true,
      file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const lineAt = (offset) => source.getLineAndCharacterOfPosition(offset).line + 1;
    const side = file.split("/")[0];
    for (const diagnostic of source.parseDiagnostics) errors.push(`${file}:${lineAt(diagnostic.start ?? 0)}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, " ")}`);
    const visit = (node) => {
      if (ts.isCallExpression(node)) {
        const method = testCall(ts, node.expression);
        if (method && !["each", "factory"].includes(method.mode)) {
          const title = titleOf(ts, node.arguments[0], source);
          const n = lineAt(node.getStart(source));
          // Playwright test.fail(true, ...) and test.skip(condition, ...)
          // are modifiers on a surrounding test, not test declarations.
          if (method.mode !== "conditional" || title !== null) {
            const parsed = title === null ? null : titleTags(title);
            if (!parsed) errors.push(`${file}:${n}: test has no supported leading traceability label (AC, UC, BR, TECH or SUITE)`);
            else rows.push({ file, line: n, side, kind: "Test", ...parsed });
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    // Use explicit AC comments and existing plain AC assertion-block comments.
    // Ignore TODO/FIXME notes: they are proposed changes, not test evidence.
    for (const [i, textLine] of lines(text).entries()) {
      const comment = textLine.match(/^\s*(?:\/\/|\/\*+|\*)\s*(.*)$/)?.[1];
      if (!comment || /^(TODO|FIXME|NOTE)\b/i.test(comment)) continue;
      const tags = ofType(comment, "AC");
      if (!tags.length) continue;
      rows.push({ file, line: i + 1, side, kind: "Assertion comment", tags, title: comment.replace(/^(?:\[[^\]]+\])+\s*/, "").replace(/\*\/$/, "").trim() });
    }
  }
  return rows.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.kind.localeCompare(b.kind));
}

function specLink(def, from = indexFile) {
  // US definitions are plain list items; other IDs use heading anchors.
  const fragment = def.id.startsWith("US-") ? "" : "#" + def.anchor;
  return `[${def.id}](${rel(from, def.file)}${fragment})`;
}

function sourceLink(row) {
  const location = `${path.basename(row.file)}:L${row.line}`;
  return `[${location}](${rel(indexFile, row.file)}#L${row.line})`;
}

function buildIndex(definitions, rows) {
  const out = [
    "# PulseFlow - Test / Acceptance Criteria Traceability Index",
    "",
    "<!-- Generated by node scripts/traceability.mjs --write. Do not edit by hand. -->",
    "",
    "Forward mapping: Feature → Use Case → Acceptance Criterion → Backend / Frontend test source. Reverse mapping: each test declaration or AC comment links to its referenced requirement(s).",
    "",
    "- A link indicates a related assertion, not necessarily complete coverage or a passing test. Empty cells mean **no mapped test**, not proof that no test exists.",
    "- `[TECH]` = technical test without a specific business requirement; `[SUITE]` = grouped test. UC/BR-only tests and technical tests appear in the reverse index.",
    "- Each row in the reverse index is a source declaration or comment, not necessarily an executed test; parameterized tests can expand to multiple cases. TODO/FIXME comments are not evidence.",
    "- A mapped source does not prove that all branches of the criterion have been exercised. Future/proposed criteria may intentionally have no source mapping.",
    "",
    "## Coverage interpretation and limitations",
    "",
    "- Direct assertions verify a particular behavior; Partial assertions verify some conditions; Support checks provide technical evidence. The index does not assign per-criterion coverage verdicts or pass rates.",
    "- Frontend Playwright scenarios use mocked API responses; they do not establish real backend persistence, permissions, transactions or email delivery.",
    "- Backend [auth HTTP integration](../../backend/tests/auth/backendAuthE2e.test.ts) mocks PostgreSQL despite its filename. Real database tests require an isolated test database and `RUN_DB_INTEGRATION=1` where specified.",
    "- [Document service smoke](../../backend/tests/ai/documentServiceSmoke.ts) is separate from `npm run test:all`.",
    "- [Personal tasks mobile regression](../../frontend/tests/e2e/personal-tasks.spec.ts) uses `test.fail()` for known horizontal overflow at 390px; this is an expected failure, not evidence of a fix.",
    "- Personal Tasks has no task search/filter controls; Calendar task details are read-only. Legacy scheduling component tests do not establish that scheduling is exposed in the current Calendar page.",
    "- Future/proposed criteria remain visible even when no tests are mapped. Group calendar AC IDs ending in `-G` are distinct from the personal calendar IDs.",
    "",
  ];
  const acs = [...definitions.values()].filter((d) => d.id.startsWith("AC-"));
  const byAc = new Map(acs.map((a) => [a.id, rows.filter((r) => r.tags.includes(a.id))]));
  const matched = acs.filter((a) => byAc.get(a.id).length).length;
  out.push(`**Source inventory:** ${acs.length} ACs; ${matched} with mapped source references; ${acs.length - matched} without mapped references. ${rows.filter((r) => r.kind === "Test").length} named declarations; ${rows.filter((r) => r.kind !== "Test").length} annotated comments. These are not runtime test counts.`, "");
  const features = new Set([
    ...Object.keys(featureNames),
    ...[...definitions.values()].filter((d) => d.id.startsWith("UC-")).map((d) => d.feature),
  ]);
  for (const feature of features) {
    const title = featureNames[feature] ?? feature.replace(/-feature$/, "").replace(/-/g, " ");
    out.push(`## ${title}`, "");
    for (const uc of [...definitions.values()].filter((d) => d.id.startsWith("UC-") && d.feature === feature).sort((a, b) => a.id.localeCompare(b.id))) {
      out.push(`### ${uc.id}: ${md(uc.title)}`, "", `Use case: ${specLink(uc)}${uc.future ? " · Future — outside V1" : ""}.`, "");
      const criteria = acs.filter((a) => a.uc === uc.id);
      if (!criteria.length) {
        out.push("No individual AC defined yet.", "");
        continue;
      }
      out.push("| AC | Description | Scope | Backend source | Frontend source |", "|---|---|---|---|---|");
      for (const ac of criteria) {
        const rowLinks = (side) => byAc.get(ac.id).filter((r) => r.side === side).map(sourceLink).join("<br>") || "—";
        const scope = uc.future || ac.future ? (ac.proposed ? "Future / Proposed" : "Future") : ac.proposed ? "Proposed" : "V1";
        const title = md(ac.title || "(See criterion)");
        out.push(`| <a id="${ac.id.toLowerCase()}"></a>${specLink(ac)} | ${title} | ${scope} | ${rowLinks("backend")} | ${rowLinks("frontend")} |`);
      }
      out.push("");
    }
  }
  out.push("## Reverse index — source to requirements", "", "Use this section to find all references attached to a particular test, including UC/BR-only and technical tests. Comments are source locations, not separate test cases.", "");
  for (const side of ["backend", "frontend"]) {
    out.push(`### ${side === "backend" ? "Backend" : "Frontend"}`, "");
    for (const file of [...new Set(rows.filter((r) => r.side === side).map((r) => r.file))]) {
      out.push(`#### \`${file}\``, "", "| Source | References | Test / assertion comment |", "|---|---|---|");
      for (const row of rows.filter((r) => r.file === file)) {
        const references = row.tags.map((tag) => definitions.has(tag) ? specLink(definitions.get(tag)) : tag).join(", ");
        out.push(`| ${sourceLink(row)} | ${references} | ${row.kind === "Test" ? "" : "Comment: "}${md(row.title)}${row.dynamic ? " (parameterized references)" : ""} |`);
      }
      out.push("");
    }
  }
  return out.join("\n");
}

function allAnchors(text) {
  const anchors = new Set();
  const occurrences = new Map();
  for (const line of lines(text)) {
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    if (heading) {
      const base = slug(heading[1]);
      const n = occurrences.get(base) ?? 0;
      occurrences.set(base, n + 1);
      anchors.add(n ? base + "-" + n : base);
    }
    for (const match of line.matchAll(/<a\s+(?:id|name)="([^"]+)"/g)) anchors.add(match[1]);
  }
  return anchors;
}

function checkLinks(root, files, virtual, errors) {
  const cache = new Map();
  const contents = (file) => {
    if (!cache.has(file)) cache.set(file, virtual.get(file) ?? read(root, file));
    return cache.get(file);
  };
  for (const file of files) {
    let inFence = false;
    for (const [i, line] of lines(contents(file)).entries()) {
      if (/^\s*(?:```|~~~)/.test(line)) { inFence = !inFence; continue; }
      if (inFence) continue;
      for (const m of line.matchAll(/!?\[([^\]\n]+)\]\(([^)\n]+)\)/g)) {
        const url = m[2].trim().replace(/^<(.+)>$/, "$1");
        if (/^[a-z][a-z\d+.-]*:/i.test(url) || url.startsWith("//")) continue; // local links only
        let targetPath, anchor;
        try { [targetPath, anchor] = decodeURIComponent(url).split("#", 2); }
        catch { errors.push(`${file}:${i + 1}: invalid link encoding ${url}`); continue; }
        const target = targetPath ? slash(path.normalize(path.join(path.dirname(file), targetPath))) : file;
        const resolved = path.resolve(root, target);
        const relative = path.relative(root, resolved);
        if (relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative)) {
          errors.push(`${file}:${i + 1}: local link points outside the repository ${url}`);
          continue;
        }
        if (!virtual.has(target) && !fs.existsSync(path.join(root, target))) {
          errors.push(`${file}:${i + 1}: broken link ${url}`);
          continue;
        }
        if (!anchor) continue;
        if (/\.md$/i.test(target)) {
          if (!allAnchors(contents(target)).has(anchor)) errors.push(`${file}:${i + 1}: missing anchor ${url}`);
          const label = m[1];
          if (/^(?:US-\d+|UC-\d+|BR-[A-Z]+-\d+|AC-\d+-\d+(?:-G)?)$/.test(label) &&
              anchor !== label.toLowerCase() && !anchor.startsWith(label.toLowerCase() + "-")) {
            errors.push(`${file}:${i + 1}: requirement link ${label} points to a different anchor ${url}`);
          }
        } else if (/^L\d+(?:-L\d+)?$/.test(anchor)) {
          const nums = [...anchor.matchAll(/L(\d+)/g)].map((m) => Number(m[1]));
          const len = lines(contents(target)).length;
          if (nums.some((n) => n < 1 || n > len) || (nums.length === 2 && nums[0] > nums[1])) errors.push(`${file}:${i + 1}: invalid source line ${url}`);
        }
      }
    }
  }
}

export function analyze(root = projectRoot) {
  const errors = [];
  if (fs.existsSync(path.join(root, "specs/use-case-index.md"))) errors.push("specs/use-case-index.md is superseded by specs/requirements-index.md");
  const specs = walk(root, "specs", (file) => file.endsWith(".md"));
  const docs = walk(root, "docs", (file) => file.endsWith(".md") && file !== indexFile);
  const definitions = collectSpecs(root, specs, errors);
  const { relations, intro } = collectRequirementsIndex(root, definitions, errors);
  const rows = collectTests(root, errors);
  const virtual = new Map([
    [requirementsFile, buildRequirementsIndex(definitions, relations, intro)],
    [indexFile, buildIndex(definitions, rows)],
  ]);
  const checkIds = (text, source) => {
    for (const id of ids(text)) if (!definitions.has(id)) errors.push(`${source}: unknown requirement ID ${id}`);
  };
  for (const file of [...specs, ...docs, "README.md"]) checkIds(virtual.get(file) ?? read(root, file), file);
  for (const file of testFiles(root)) checkIds(read(root, file), file);
  for (const row of rows) checkIds(row.tags.join(" ") + " " + row.title, `${row.file}:${row.line}`);
  checkLinks(root, [...specs, ...docs, "README.md", indexFile], virtual, errors);
  return { errors: [...new Set(errors)], virtual, definitions, relations, rows };
}

function main() {
  const mode = process.argv[2] ?? "--check";
  if (!["--check", "--write"].includes(mode) || process.argv.length > 3) throw new Error("Usage: node scripts/traceability.mjs [--check|--write]");
  const { errors, virtual, definitions, rows } = analyze();
  if (errors.length) {
    console.error(errors.map((e) => "ERROR: " + e).join("\n"));
    process.exitCode = 1;
    return;
  }
  const stale = [...virtual].filter(([file, value]) => !fs.existsSync(path.join(projectRoot, file)) || read(projectRoot, file) !== value);
  if (mode === "--check" && stale.length) {
    console.error("Stale generated traceability files:\n" + stale.map(([f]) => "  " + f).join("\n"));
    console.error("Run node scripts/traceability.mjs --write");
    process.exitCode = 1;
    return;
  }
  if (mode === "--write") for (const [file, value] of stale) {
    fs.mkdirSync(path.dirname(path.join(projectRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(projectRoot, file), value, "utf8");
    console.log("Updated " + file);
  }
  const count = (type) => [...definitions.keys()].filter((id) => id.startsWith(type + "-")).length;
  console.log(`Traceability OK: ${count("US")} US, ${count("UC")} UC, ${count("BR")} BR, ${count("AC")} AC; ${rows.filter((r) => r.kind === "Test").length} named test declarations, ${rows.filter((r) => r.kind !== "Test").length} AC comments.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
