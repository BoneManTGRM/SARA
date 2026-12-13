import assert from "node:assert/strict";
import { execFile, execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { devNull } from "node:os";
import { join, resolve } from "node:path";
import { test, type TestContext } from "node:test";
import { promisify } from "node:util";

// Black box only. These oracles come from Git and CR-1, never the planner.
const cli = resolve("scripts/change-review/run.ts");
const args = ["--experimental-strip-types", cli, "task.json"];
const env = {
  PATH: process.env.PATH,
  GIT_CONFIG_GLOBAL: devNull,
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_NO_LAZY_FETCH: "1",
};
const origin = "https://github.com/BoneManTGRM/SARA.git";
const marker = "synthetic-input-never-log-403";
const text = (file: string) => readFileSync(file, "utf8");

function fixture(t: TestContext) {
  mkdirSync(".cache", { recursive: true, mode: 0o700 });
  const cwd = mkdtempSync(resolve(".cache/change-review-test-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...params: string[]) => execFileSync("git", params, { cwd, env, encoding: "utf8" }).trim();
  git("init", "--quiet", "--template=");
  git("remote", "add", "origin", origin);
  const put = (file: string, data: unknown) => writeFileSync(join(cwd, file), JSON.stringify(data));
  const call = (...extra: string[]) => {
    const result = spawnSync(process.execPath, [...args, ...extra], { cwd, env, encoding: "utf8", timeout: 20_000 });
    assert.ifError(result.error);
    assert.doesNotMatch(result.stdout + result.stderr, new RegExp(marker));
    return { code: result.status, output: JSON.parse(result.stdout) };
  };
  return { cwd, git, put, call };
}

// Unreferenced trees/commits inside the disposable repository. No source
// checkout, configured remote or hook is consulted for the synthetic cases.
function example(t: TestContext) {
  const repo = fixture(t);
  const { cwd, git, put } = repo;
  const snapshot = (parents: string[]) => {
    git("add", "src", "tests");
    return git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid",
      "commit-tree", git("write-tree"), ...parents, "-m", marker);
  };
  mkdirSync(join(cwd, "src"));
  mkdirSync(join(cwd, "tests"));
  put("src/widget.ts", 1);
  put("tests/old.test.ts", 1);
  const base = snapshot([]);
  put("src/widget.ts", marker);
  writeFileSync(join(cwd, "tests/widget.test.ts"), `throw new Error("${marker}");`);
  rmSync(join(cwd, "tests/old.test.ts"));
  const head = snapshot(["-p", base]);
  const task = { objective: "change-review", base, head };
  put("task.json", task);
  return { ...repo, task };
}

test("CR-1 checks only the named commits, joins duplicate requests and delivers one stable review", async t => {
  const { cwd, call, task } = example(t);
  writeFileSync(join(cwd, "src/widget.ts"), "uncommitted");
  const run = async () => {
    const { stdout, stderr } = await promisify(execFile)(process.execPath, args, { cwd, env, timeout: 20_000 });
    assert.doesNotMatch(stdout + stderr, new RegExp(marker));
    return JSON.parse(stdout);
  };
  const [a, b] = await Promise.all([run(), run()]);
  assert.equal(a.status, "PASS");
  assert.equal(b.status, "PASS");
  assert.equal(a.taskId, b.taskId);
  assert.deepEqual([a.metrics.collected, b.metrics.collected].sort(), [0, 2]);
  assert.equal(Number(a.metrics.reused) + Number(b.metrics.reused), 1);
  assert.match(a.taskId, /^[a-f0-9]{64}$/);
  assert.match(a.digest, /^[a-f0-9]{64}$/);
  assert.equal(a.digest, b.digest);
  assert.deepEqual(a.report, b.report);
  assert.deepEqual(a.report.input, task);
  assert.equal(a.report.inputVersion, a.inputVersion);
  assert.equal(a.report.disposition, "OWNER_REVIEW_ONLY");
  assert.deepEqual(a.report.files.map((file: {path: string, status: string}) => [file.path, file.status]), [
    ["src/widget.ts", "M"], ["tests/old.test.ts", "D"], ["tests/widget.test.ts", "A"],
  ]);
  assert.deepEqual(a.report.files[0].tests, ["tests/widget.test.ts"]);
  assert.deepEqual(a.report.files[1].tests, []);
  assert.deepEqual(a.report.files[2].tests, ["tests/widget.test.ts"]);
  assert.equal(text(join(cwd, "src/widget.ts")), "uncommitted");
  const state = join(cwd, ".cache/change-review");
  assert.deepEqual(readdirSync(state), [a.taskId]);
  const path = join(state, a.taskId, "report.json");
  assert.deepEqual(JSON.parse(text(path)), a.report);
  const checked = call("--check", path);
  assert.equal(checked.code, 0);
  assert.equal(checked.output.status, "PASS");
  assert.equal(checked.output.digest, a.digest);
  for (const name of readdirSync(state, { recursive: true, encoding: "utf8" })) {
    if (/\.jsonl?$/.test(name)) assert.ok(!text(join(state, name)).includes(marker), name);
  }
});

test("CR-1 rejects changed evidence, invented tests and approval claims without rewriting the original", t => {
  const { cwd, call, put } = example(t);
  const good = call();
  assert.equal(good.code, 0);
  const path = join(cwd, ".cache/change-review", good.output.taskId, "report.json");
  const original = text(path);
  const report = JSON.parse(original);
  const [first, ...rest] = report.files;
  for (const [field, replacement] of Object.entries({
    binding: { inputVersion: "0".repeat(64) },
    inventory: { files: rest },
    plan: { files: [{ ...first, tests: ["tests/invented.test.ts"] }, ...rest] },
    delivery: { disposition: "APPROVED" },
  })) {
    const file = `${field}.json`;
    put(file, { ...report, ...replacement });
    const bad = call("--check", file);
    assert.equal(bad.code, 1, field);
    assert.equal(bad.output.status, "FAIL");
    const gate = bad.output.checks.find((check: { id: string }) => check.id === field);
    assert.equal(gate.status, "FAIL", field);
    assert.ok(gate.reason && gate.evidence);
    assert.equal(text(path), original);
  }
  assert.deepEqual(call().output.report, report);
});

test("CR-1 refuses invalid, unauthorized or reversed input before delivery", t => {
  const { cwd, git, put, call, task } = example(t);
  const rejects = (data: unknown) => {
    put("task.json", data);
    const denied = call();
    assert.equal(denied.code, 1);
    assert.ok(["BLOCKED", "FAIL"].includes(denied.output.status));
    assert.ok(!denied.output.report);
  };
  rejects({ ...task, objective: marker });
  rejects({ ...task, release: true });
  rejects({ ...task, head: task.base });
  rejects({ ...task, head: "HEAD" });
  rejects({ ...task, head: task.base, base: task.head });
  git("remote", "set-url", "origin", "https://example.invalid/BoneManTGRM/SARA.git");
  rejects(task);
  const state = join(cwd, ".cache/change-review");
  if (existsSync(state)) {
    assert.ok(!readdirSync(state, { recursive: true, encoding: "utf8" }).some(name => name.endsWith("report.json")));
  }
});

test("CR-1 PR #200 matches the first-parent inventory and includes both surviving changed tests", t => {
  const task = {
    objective: "change-review",
    base: "5b6180a4351405b17213afc708fedb8583c05c12",
    head: "dcfb6ac3df4bc02ffeaf8c1ef566c619e1e0d630",
  };
  assert.deepEqual(JSON.parse(text("tasks/pr-200.json")), task);
  if ([task.base, task.head].some(id => spawnSync("git", ["cat-file", "-e", id], { env }).status !== 0)) {
    t.skip("PR #200 history unavailable in this checkout");
    return;
  }
  const { cwd, put, call } = fixture(t);
  const objects = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-path", "objects"], { encoding: "utf8" });
  mkdirSync(join(cwd, ".git/objects/info"), { recursive: true });
  writeFileSync(join(cwd, ".git/objects/info/alternates"), objects);
  put("task.json", task);
  const { code, output } = call();
  assert.equal(code, 0);
  assert.equal(output.status, "PASS");
  assert.deepEqual(output.checks.map((c: { id: string }) => c.id).sort(), ["binding", "delivery", "inventory", "plan"]);
  for (const check of output.checks) {
    assert.equal(check.status, "PASS");
    assert.ok(check.reason && check.evidence);
  }
  const files = output.report.files;
  assert.deepEqual(files.map((f: {status: string, path: string}) => f.status + " " + f.path), [
    "A docs/work-cards/project-report-workflow.md",
    "M scripts/qualify-owner-conversation-ui.ts",
    "M src/kernel.ts",
    "A src/project-report.ts",
    "M src/second-brain-ui.ts",
    "M src/second-brain.ts",
    "M src/server.ts",
    "A tests/project-report.test.ts",
    "M tests/second-brain-ui-race.test.ts",
  ]);
  assert.deepEqual(output.report.manualReview, [
    "docs/work-cards/project-report-workflow.md",
    "scripts/qualify-owner-conversation-ui.ts",
  ]);
  assert.deepEqual([...new Set(files.flatMap((file: { tests: string[] }) => file.tests))].sort(), [
    "tests/http.test.ts",
    "tests/policy.test.ts",
    "tests/project-report.test.ts",
    "tests/recovery-kernel.test.ts",
    "tests/second-brain-answers.test.ts",
    "tests/second-brain-evaluation.test.ts",
    "tests/second-brain-http.test.ts",
    "tests/second-brain-ui-race.test.ts",
    "tests/second-brain.test.ts",
  ]);
  for (const file of files) {
    assert.ok(file.area);
    if (file.path.startsWith("tests/")) assert.ok(file.tests.includes(file.path));
    if (file.path === "src/project-report.ts") assert.ok(file.tests.includes("tests/project-report.test.ts"));
    assert.equal(output.report.manualReview.includes(file.path), !file.tests.length);
  }
});

// These fault tests additionally use the module seam, always in a disposable
// checkout and a separate process. No fault switches exist in user requests.
function interrupt(cwd: string, fault: string) {
  const source = new URL("../scripts/change-review/", import.meta.url);
  const code = `
    import { review } from '${source}workflow.ts';
    import { changes } from '${source}collect.ts';
    import { readFileSync, readdirSync } from 'node:fs';
    import { setTimeout as delay } from 'node:timers/promises';
    const task = JSON.parse(readFileSync('task.json', 'utf8'));
    const result = await review(task, { changes, tests: async () => { ${fault} } });
    console.log(JSON.stringify(result));
  `;
  const run = spawnSync(process.execPath, ["--experimental-strip-types", "--input-type=module", "-e", code],
    { cwd, env, encoding: "utf8", timeout: 10_000 });
  assert.ifError(run.error);
  return run;
}

test("CR-1 process death after the first checkpoint releases the lock and resumes one branch", t => {
  const { cwd, call } = example(t);
  const crash = interrupt(cwd, `
    while (!readdirSync('.cache/change-review', {recursive:true}).some(x => x.endsWith('/changes.json'))) {
      await delay(10);
    }
    process.exit(77);
  `);
  assert.equal(crash.status, 77, crash.stderr);
  const resumed = call();
  assert.equal(resumed.code, 0);
  assert.equal(resumed.output.metrics.collected, 1);
  const repeated = call();
  assert.equal(repeated.output.digest, resumed.output.digest);
  assert.equal(repeated.output.metrics.collected, 0);
});

test("CR-1 rejects fresh producer disagreement, isolates failures and preserves verified work", t => {
  for (const [fault, cause] of [
    ["return ['tests/fake.test.ts']", "integration"],
    ["throw Error('dependency')", "dependency"],
  ]) {
    const { cwd, call } = example(t);
    const initial = interrupt(cwd, fault);
    assert.equal(initial.status, 0, initial.stderr);
    const result = JSON.parse(initial.stdout);
    assert.equal(result.cause, cause);
    assert.equal(result.status, cause === "integration" ? "FAIL" : "BLOCKED");
    assert.equal(result.metrics.collected, 2);
    const dir = join(cwd, ".cache/change-review", result.taskId);
    assert.ok(!existsSync(join(dir, "report.json")));
    assert.ok(existsSync(join(dir, "changes.json")));
    const restored = call();
    assert.equal(restored.code, 0);
    assert.equal(restored.output.metrics.collected, 1);
  }
});

test("CR-1 repairs an altered report and one corrupt checkpoint with two distinct reasons", t => {
  const { cwd, call, put } = example(t);
  const first = call().output;
  const dir = ".cache/change-review/" + first.taskId;
  const task = text(join(cwd, "task.json"));
  put(dir + "/report.json", { ...first.report, files: [] });
  writeFileSync(join(cwd, dir, "tests.json"), "{");
  const repaired = call().output;
  assert.equal(repaired.status, "PASS");
  assert.deepEqual(repaired.report, first.report);
  assert.equal(repaired.digest, first.digest);
  assert.equal(repaired.metrics.collected, 1);
  assert.equal(repaired.metrics.firstPass, false);
  assert.equal(repaired.metrics.repairs.length, 2);
  assert.match(repaired.metrics.repairs[0], /inventory/);
  assert.match(repaired.metrics.repairs[1], /tests/);
  assert.equal(text(join(cwd, "task.json")), task);
  assert.equal(call("--check", dir + "/report.json").code, 0);
});
