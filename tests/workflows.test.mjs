// Runs every workflow against a fake `host`, the way Grok Build calls them.
// No model is called. Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const WF = join(ROOT, "workflows");
const files = readdirSync(WF).filter((f) => f.endsWith(".js"));
const ALLOWED_KEYS = new Set(["name", "description", "when_to_use", "phase"]);
const ALLOWED_OPTS = new Set(["label", "readonly", "schema", "model"]);
const MODELS = { plan: "PLAN-M", check: "CHECK-M", build: "BUILD-M", scan: "SCAN-M" };

function frontMatter(src) {
  const m = src.match(/^\/\*\*\n \* ---\n([\s\S]*?)\n \* ---\n \*\//);
  assert.ok(m, "front matter comment must open the file");
  return m[1].split("\n").map((l) => l.replace(/^ \* ?/, "")).filter(Boolean).map((l) => {
    const i = l.indexOf(":");
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  });
}

let n = 0;
async function load(file, config = {}) {
  let src = readFileSync(join(WF, file), "utf8");
  const block = { models: MODELS, skipCheckSizes: [], specialistsOff: [], maxFixRounds: 2, ...config };
  src = src.replace(/const GOD_MODE = .*;/, `const GOD_MODE = ${JSON.stringify(block)};`);
  const dir = mkdtempSync(join(tmpdir(), "gm-"));
  const path = join(dir, `${file.replace(".js", "")}-${n++}.mjs`);
  writeFileSync(path, src);
  return (await import(pathToFileURL(path))).default;
}

// answer(label, prompt, opts) returns { status, text, structured }
function fakeHost(answer) {
  const calls = [];
  globalThis.host = {
    agent(prompt, opts) {
      calls.push({ prompt, opts });
      for (const k of Object.keys(opts)) assert.ok(ALLOWED_OPTS.has(k), `unknown host.agent option ${k}`);
      const out = answer(opts.label, prompt, opts) ?? { structured: {} };
      return { wait: async () => ({ status: "completed", text: "ok", ...out }) };
    },
  };
  return calls;
}

for (const file of files) {
  test(`${file}: front matter is valid`, () => {
    const src = readFileSync(join(WF, file), "utf8");
    const fm = frontMatter(src);
    const keys = fm.map(([k]) => k);
    for (const k of keys) assert.ok(ALLOWED_KEYS.has(k), `key ${k}`);
    for (const k of keys) if (k !== "phase") assert.equal(keys.filter((x) => x === k).length, 1, `${k} twice`);
    const name = fm.find(([k]) => k === "name")[1];
    assert.equal(`${name}.js`, file);
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(fm.find(([k]) => k === "description")[1].length > 20);
    const phases = fm.filter(([k]) => k === "phase").map(([, v]) => v.split(" -- ")[0].trim());
    assert.equal(new Set(phases).size, phases.length, "phase titles must differ");
    // Every agent label "Phase/name" must use a declared phase title.
    for (const m of src.matchAll(/run\(\s*[`"]([A-Za-z]+)\//g)) assert.ok(phases.includes(m[1]), `label phase ${m[1]} in ${file}`);
    assert.ok(src.includes("// god-mode:config:begin") && src.includes("// god-mode:config:end"));
    assert.ok(!/^\s*import /m.test(src), "no imports");
  });
}

const PLAN = { plan: "1. edit a.py", files: ["src/billing/charge.py"], test_command: "pytest -q", size: "M" };

test("ship-it: routes each step to its tier, reviewers are read-only, scribe logs the run", async () => {
  const shipIt = await load("ship-it.js");
  const calls = fakeHost((label) => {
    if (label === "Recall/memory") return { structured: { memory: "fix: rounding", files: ["src/billing/charge.py"], size: "M" } };
    if (label === "Plan/planner" || label === "Check/planner-revision") return { structured: PLAN };
    if (label === "Check/plan-checker") return { structured: { verdict: "revise", problems: ["missing caller in invoices.py"] } };
    if (label === "Build/builder") return { structured: { changed_files: ["src/billing/charge.py", "tests/test_charge.py"], tests_passed: true } };
    if (label.startsWith("Review/") && label !== "Review/verifier") return { structured: { findings: [] } };
    return { structured: {} };
  });
  const out = await shipIt("charge the card in cents, not dollars");
  const by = Object.fromEntries(calls.map((c) => [c.opts.label, c.opts]));
  assert.equal(by["Plan/planner"].model, "PLAN-M");
  assert.equal(by["Check/plan-checker"].model, "CHECK-M");
  assert.equal(by["Check/planner-revision"].model, "PLAN-M");
  assert.equal(by["Build/builder"].model, "BUILD-M");
  assert.equal(by["Recall/memory"].model, "SCAN-M");
  assert.equal(by["Review/security"].readonly, true);
  assert.equal(by["Review/security"].model, "SCAN-M");
  assert.ok(by["Review/tests"], "tests reviewer always runs");
  assert.ok(!by["Review/frontend"], "frontend reviewer only when the diff has UI files");
  assert.ok(!by["Review/verifier"], "no verifier when nothing was found");
  const scribe = calls.find((c) => c.opts.label === "Learn/scribe").prompt;
  const json = scribe.match(/ledger add --json '(.*?)'\n/)[1].replace(/'\\''/g, "'");
  const row = JSON.parse(json);
  assert.equal(row.workflow, "ship-it");
  assert.equal(row.check_found, 1);
  assert.equal(row.build_ok, true);
  assert.equal(row.result, "pass");
  assert.match(out, /ship-it: pass/);
  // Cache-friendly: every prompt starts with the same role line shape.
  for (const c of calls) assert.match(c.prompt, /^Act as the [a-z-]+ agent defined in \.grok\/agents\//);
});

test("ship-it: fix rounds stop at maxFixRounds when tests keep failing", async () => {
  const shipIt = await load("ship-it.js", { maxFixRounds: 2 });
  const calls = fakeHost((label) => {
    if (label === "Recall/memory") return { structured: { memory: "", files: [], size: "S" } };
    if (label.startsWith("Plan/")) return { structured: { ...PLAN, size: "S" } };
    if (label === "Check/plan-checker") return { structured: { verdict: "ok", problems: [] } };
    if (label === "Build/builder" || label.startsWith("Fix/")) return { structured: { changed_files: ["a.py"], tests_passed: false, test_output: "AssertionError" } };
    if (label.startsWith("Review/") && label !== "Review/verifier") return { structured: { findings: [] } };
    return { structured: {} };
  });
  const out = await shipIt({ task: "fix it" });
  assert.equal(calls.filter((c) => c.opts.label.startsWith("Fix/")).length, 2);
  assert.match(out, /ship-it: fail/);
});

test("ship-it: small tasks skip the plan check when tuning says so", async () => {
  const shipIt = await load("ship-it.js", { skipCheckSizes: ["S"] });
  const calls = fakeHost((label) => {
    if (label === "Recall/memory") return { structured: { memory: "", files: ["README.md"], size: "S" } };
    if (label.startsWith("Plan/")) return { structured: { ...PLAN, files: ["README.md"], size: "S" } };
    if (label === "Build/builder") return { structured: { changed_files: ["README.md"], tests_passed: true } };
    if (label.startsWith("Review/")) return { structured: { findings: [] } };
    return { structured: {} };
  });
  await shipIt("fix a typo in the README");
  assert.ok(!calls.some((c) => c.opts.label.startsWith("Check/")));
});

test("ship-it: confirmed findings go through the verifier and a fix round", async () => {
  const shipIt = await load("ship-it.js");
  const calls = fakeHost((label) => {
    if (label === "Recall/memory") return { structured: { memory: "", files: ["web/components/Cart.tsx"], size: "M" } };
    if (label.startsWith("Plan/")) return { structured: { ...PLAN, files: ["web/components/Cart.tsx"] } };
    if (label === "Check/plan-checker") return { structured: { verdict: "ok", problems: [] } };
    if (label === "Build/builder") return { structured: { changed_files: ["web/components/Cart.tsx"], tests_passed: true } };
    if (label === "Review/frontend") return { structured: { findings: [{ where: "Cart.tsx:12", problem: "stale total", fix: "dep", priority: "P1" }] } };
    if (label === "Review/verifier") return { structured: { confirmed: [{ where: "Cart.tsx:12", problem: "stale total", fix: "dep", priority: "P1" }], by_specialist: { frontend: 1 } } };
    if (label.startsWith("Fix/")) return { structured: { changed_files: ["web/components/Cart.tsx"], tests_passed: true, unresolved: [] } };
    if (label.startsWith("Review/")) return { structured: { findings: [] } };
    return { structured: {} };
  });
  const out = await shipIt("show the cart total live");
  assert.ok(calls.some((c) => c.opts.label === "Review/frontend"));
  assert.equal(calls.find((c) => c.opts.label === "Review/verifier").opts.model, "CHECK-M");
  assert.equal(calls.filter((c) => c.opts.label.startsWith("Fix/")).length, 1);
  assert.match(out, /ship-it: pass/);
});

test("fix-bug: a non-bug stops after triage and is still logged", async () => {
  const fixBug = await load("fix-bug.js");
  const calls = fakeHost((label) => {
    if (label === "Triage/triage") return { structured: { real_bug: false, why_not: "duplicate of #12", severity: "P3", summary: "dup", suspect_files: [], known_fix: "", repro: "" } };
    return { structured: {} };
  });
  const out = await fixBug("TypeError in checkout");
  assert.deepEqual(calls.map((c) => c.opts.label), ["Triage/triage", "Learn/scribe"]);
  assert.match(out, /Not a bug/);
});

test("fix-bug: reuses a known fix and saves a recipe", async () => {
  const fixBug = await load("fix-bug.js");
  const calls = fakeHost((label) => {
    if (label === "Triage/triage") return { structured: { real_bug: true, severity: "P1", summary: "None total on empty cart", suspect_files: ["src/cart.py"], known_fix: ".grok/memory/fixes/empty-cart.md: guard in total()", repro: "empty cart" } };
    if (label === "Reproduce/test") return { structured: { test_file: "tests/test_cart.py", test_command: "pytest tests/test_cart.py", fails_before: true } };
    if (label === "Fix/builder") return { structured: { changed_files: ["src/cart.py"], tests_passed: true, cause: "no guard" } };
    if (label.startsWith("Verify/")) return { structured: { ok: true, problems: [] } };
    return { structured: {} };
  });
  const out = await fixBug("500 on checkout with an empty cart");
  const fix = calls.find((c) => c.opts.label === "Fix/builder");
  assert.match(fix.prompt, /fixed something similar before/);
  assert.equal(fix.opts.model, "BUILD-M");
  assert.equal(calls.find((c) => c.opts.label === "Verify/check-1").opts.readonly, true);
  assert.match(calls.at(-1).prompt, /memory add fix/);
  assert.match(out, /Reused a fix/);
});

test("review-squad: picks specialists from the diff and keeps only verified findings", async () => {
  const review = await load("review-squad.js");
  const calls = fakeHost((label) => {
    if (label === "Scope/diff") return { structured: { files: ["db/migrations/0042_add_index.sql", "api/routes/orders.py"], summary: "add orders filter", checks: "", size: "M" } };
    if (label === "Review/database") return { structured: { findings: [{ where: "0042:1", problem: "locks table", fix: "CONCURRENTLY", priority: "P1" }] } };
    if (label === "Verify/verifier") return { structured: { confirmed: [{ where: "0042:1", problem: "locks table", fix: "CONCURRENTLY", priority: "P1" }], by_specialist: { database: 1 } } };
    if (label.startsWith("Review/")) return { structured: { findings: [] } };
    return { structured: {} };
  });
  const out = await review("origin/main");
  const labels = calls.map((c) => c.opts.label);
  for (const s of ["Review/database", "Review/api", "Review/tests"]) assert.ok(labels.includes(s), s);
  assert.ok(!labels.includes("Review/frontend"));
  assert.match(out, /1 confirmed finding/);
  assert.match(calls.at(-1).prompt, /learn add --check/);
});

test("review-squad: specialists turned off by tuning do not run", async () => {
  const review = await load("review-squad.js", { specialistsOff: ["api"] });
  const calls = fakeHost((label) => {
    if (label === "Scope/diff") return { structured: { files: ["api/routes/orders.py"], summary: "x", checks: "", size: "S" } };
    if (label.startsWith("Review/")) return { structured: { findings: [] } };
    return { structured: {} };
  });
  await review("");
  assert.ok(!calls.some((c) => c.opts.label === "Review/api"));
});

test("self-improve, clean-memory, morning-report run end to end", async () => {
  for (const [file, arg] of [["self-improve.js", ""], ["clean-memory.js", null], ["morning-report.js", ""]]) {
    const fn = await load(file);
    const calls = fakeHost((label) => {
      if (label === "Gather/stats") return { structured: { ledger: "{}", tune: "- Try the cheaper composer-2.5", lessons: "", memory: "" } };
      if (label === "Think/planner") return { structured: { apply_tune: true, rule_edits: [], new_lessons: ["Use make test"], agent_edits: [], skill_ideas: [], summary: "cheaper builds" } };
      if (label === "Scan/gc") return { structured: { plan: "merge 1", notes: [".grok/memory/fixes/a.md", ".grok/memory/fixes/b.md"] } };
      if (label.startsWith("Audit/")) return { structured: { stale: [".grok/memory/fixes/b.md"] } };
      if (label === "Write/brief") return { structured: { brief: "3 PRs wait for you" } };
      return { structured: {} };
    });
    const out = await fn(arg);
    assert.ok(typeof out === "string" && out.length > 10, file);
    assert.ok(calls.length >= 2, file);
    if (file === "self-improve.js") assert.match(calls.at(-1).prompt, /tune --apply/);
    if (file === "clean-memory.js") assert.match(calls.at(-1).prompt, /memory archive '.grok\/memory\/fixes\/b.md'/);
  }
});
