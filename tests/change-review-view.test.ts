import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { test } from "node:test";
import { check } from "../scripts/change-review/check.ts";
import { digest, type Input, type Snapshot } from "../scripts/change-review/contract.ts";
import { plan } from "../scripts/change-review/plan.ts";
import { selectReviewSnapshot } from "../scripts/preview-agent-studio.ts";
import { sha256 } from "../src/canonical.ts";
import { changeReviewResponse, changeReviewView } from "../src/change-review-view.ts";

const route = new URL("http://localhost/api/second-brain/change-review");
const marker = "PRIVATE_ANNOTATION";

function fixture() {
  const input: Input = { objective: "change-review", base: "a".repeat(40), head: "b".repeat(40) };
  const inputVersion = digest(input), taskId = digest(["CR-1", inputVersion]);
  const snapshot: Snapshot = {
    changes: [{ path: "docs/readme.md", status: "M" }, { path: "src/example.ts", status: "A" }],
    tests: ["tests/example.test.ts"],
  };
  const report = plan(input, inputVersion, snapshot);
  const result = {
    report, status: "PASS", digest: digest(report), taskId, inputVersion, note: marker,
    checks: check(report, input, inputVersion, snapshot),
    metrics: { elapsedMs: 12, maxRssKiB: 1234, collected: 2, reused: false,
      firstPass: true, externalActions: 0, repairs: [] as string[] },
  };
  const handoffs = [
    ["orchestrator", "request", digest(input)], ["research", "changes.json", digest(snapshot.changes)],
    ["architect", "tests.json", digest(snapshot.tests)], ["engineer", "candidate", result.digest],
    ["verifier", "report.json", result.digest], ["orchestrator", "local review", marker],
  ].map(([agent, artifact, evidence]) => ({
    taskId, inputVersion, agent, artifact, evidence, status: "PASS", nextAction: marker,
  }));
  return { result, handoffs };
}

test("projection exposes only frozen fields from a passing review and matching receipt", () => {
  const { result, handoffs } = fixture();
  const view = changeReviewView(result, handoffs);
  assert.equal(view.files.length, 2);
  assert.deepEqual(view.manualReview, ["docs/readme.md"]);
  assert.equal(view.checks.length, 4);
  assert.equal(view.handoffs.length, 6);
  assert.equal(view.metrics.externalActions, 0);
  assert.equal(view.recordedAt, null);
  assert.equal(view.digest, result.digest);
  assert.equal(view.disposition, "OWNER_REVIEW_ONLY");
  assert.doesNotMatch(JSON.stringify(view), new RegExp(marker));
  result.report.files[1].tests.pop();
  assert.deepEqual(view.files[1].tests, ["tests/example.test.ts"]);
  assert.ok(Object.isFrozen(view) && Object.isFrozen(view.files[1].tests));
  assert.throws(() => changeReviewView(result, handoffs));
});

test("projection retains actual repeat and repair history, without private repair details", () => {
  const { result, handoffs } = fixture();
  const replay = changeReviewView({ ...result, metrics: { ...result.metrics, collected: 0, reused: true } },
    [handoffs[0], handoffs[4], handoffs[4], handoffs[5]]);
  assert.equal(replay.metrics.reused, true);
  assert.equal(replay.handoffs.length, 4);
  const repaired = changeReviewView({ ...result, metrics: { ...result.metrics, firstPass: false, repairs: [marker] } },
    [handoffs[0], { ...handoffs[0], agent: "reliability", artifact: "checkpoint", evidence: marker, status: "FAIL" }, ...handoffs.slice(1)]);
  assert.equal(repaired.metrics.repairs, 1);
  assert.equal(repaired.handoffs[1].status, "FAIL");
  assert.doesNotMatch(JSON.stringify(repaired), new RegExp(marker));
});

test("projection rejects stale, failed, unsafe, and mixed-run inputs", () => {
  const edits: ((data: ReturnType<typeof fixture>) => void)[] = [
    data => { data.result.status = "FAIL"; },
    data => { data.result.checks[0].status = "FAIL"; },
    data => { data.result.checks.pop(); },
    data => { data.result.report.files[0].path = "../../secret"; },
    data => { data.result.metrics.externalActions = 1; },
    data => { data.result.metrics.collected = 1; },
    data => { data.handoffs[1].evidence = digest("wrong changes"); },
    data => { data.handoffs[0].inputVersion = "x"; },
    data => { data.handoffs[4].evidence = "x"; },
    data => { data.handoffs[1].agent = marker; },
  ];
  for (const edit of edits) {
    const data = fixture();
    edit(data);
    assert.throws(() => changeReviewView(data.result, data.handoffs), /Invalid local review/);
  }
});

test("projection digest covers the entire replay including its time, metrics and handoffs", () => {
  const { result, handoffs } = fixture();
  const at = "2026-01-15T00:00:00.123Z";
  const { snapshotDigest, ...body } = changeReviewView(result, handoffs, at);
  assert.equal(snapshotDigest, digest(body));
  assert.equal(body.recordedAt, at);
  assert.notEqual(snapshotDigest, digest({ ...body, recordedAt: null }));
  assert.notEqual(snapshotDigest, digest({ ...body, metrics: { ...body.metrics, elapsedMs: 1 } }));
  assert.notEqual(snapshotDigest, digest({ ...body, handoffs: body.handoffs.slice(1) }));
  for (const date of ["", "2026-02-30T00:00:00.000Z", "2026-01-01", marker])
    assert.throws(() => changeReviewView(result, handoffs, date), /Invalid local review/);
});

test("projection selects the earliest valid full run or rechecked reuse, ignoring damaged siblings", async t => {
  const dir = await mkdtemp(join(process.cwd(), ".receipt-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { result, handoffs } = fixture();
  const { taskId, inputVersion, status, metrics, checks } = result;
  const stamp = (day: number) => `2026-01-0${day}T00:00:00.000Z`;
  const full = { taskId, inputVersion, status, metrics, checks, handoffs, at: stamp(1) };
  const reuse = {
    ...full, metrics: { ...metrics, reused: true, collected: 0 },
    handoffs: [handoffs[0], handoffs[4], handoffs[4], handoffs[5]],
  };
  const write = (id: string, data: unknown) => writeFile(join(dir, "run-" + id + ".json"), JSON.stringify(data));
  const select = () => selectReviewSnapshot(dir, result, result);
  await writeFile(join(dir, "run-0.json"), "{");
  await writeFile(join(dir, "run-1.json"), " ".repeat(32769) + JSON.stringify(full));
  for (const [i, corrupt] of [
    { taskId: marker }, { inputVersion: marker }, { digest: marker }, { at: null }, { at: "invalid" },
    { metrics: { ...metrics, reused: true } }, { checks: checks.slice(1) }, { status: "FAIL" },
    { handoffs: handoffs.map(h => h.agent === "verifier" ? { ...h, evidence: marker } : h) },
  ].entries()) await write("2" + i, { ...full, ...corrupt });
  assert.throws(select, /No verified receipt/);
  // The winning receipt can occur beyond any fixed prefix of filenames.
  for (let i = 0; i < 130; i++) await write("3" + i, { status: "BLOCKED" });
  await write("a", { ...reuse, at: stamp(3) });
  await write("b", { ...reuse, at: stamp(2) });
  assert.equal(select().recordedAt, stamp(2));
  assert.equal(select().metrics.reused, true);
  await write("c", { ...full, at: stamp(5) });
  await write("e", { ...full, at: stamp(4) });
  await write("d", { ...full, at: stamp(4), metrics: { ...metrics, elapsedMs: 97 } });
  const winner = select();
  assert.equal(winner.recordedAt, stamp(4));
  assert.equal(winner.metrics.reused, false);
  assert.equal(winner.metrics.elapsedMs, 97);
  assert.deepEqual(winner, select());
  assert.throws(() => selectReviewSnapshot(dir, result, { ...result, digest: marker }), /failed recheck/);
  assert.throws(() => selectReviewSnapshot(dir, result, { ...result, checks: [] }), /failed recheck/);
});

test("delivery accepts a prepared snapshot only, rejects job parameters and is repeatable", () => {
  const { result, handoffs } = fixture();
  const view = changeReviewView(result, handoffs);
  assert.equal(changeReviewResponse("GET", route).status, 404);
  assert.equal(changeReviewResponse("GET", route, { ...view }).status, 404);
  assert.equal(changeReviewResponse("GET", new URL("?start=1", route), view).status, 400);
  for (const method of ["POST", "PUT", "DELETE", "PATCH", "HEAD"])
    assert.equal(changeReviewResponse(method, route, view).status, 405);
  for (let i = 0; i < 3; i++) assert.deepEqual(changeReviewResponse("GET", route, view), { status: 200, body: view });
});

test("server requires the owner, never caches a review and cannot launch a job", async t => {
  const { createSaraServer } = await import("../src/server.ts");
  const { SaraKernel } = await import("../src/kernel.ts");
  const { result, handoffs } = fixture();
  const view = changeReviewView(result, handoffs);
  const token = "test-local-review", ownerTokenSha256 = sha256(token);
  const stateDirectory = await mkdtemp(join(process.cwd(), ".review-test-"));
  t.after(() => rm(stateDirectory, { recursive: true, force: true }));
  const kernel = await SaraKernel.boot({ stateDirectory, ownerTokenSha256 });
  const before = await kernel.getStatus();
  for (const changeReview of [undefined, view]) {
    const server = createSaraServer(kernel, { ownerTokenSha256, productMode: "second_brain", changeReview });
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    try {
      const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
      const url = base + route.pathname;
      const html = await (await fetch(base)).text();
      assert.ok(html.includes('id="second-brain"'));
      assert.equal(html.includes('id="studio"'), Boolean(changeReview));
      assert.ok(!html.includes(view.digest) && !html.includes(token) && !html.includes(view.files[0].path));
      const headers = { Authorization: "Bearer " + token };
      const locked = await fetch(url);
      assert.equal(locked.status, 401);
      assert.equal(locked.headers.get("cache-control"), "no-store");
      assert.ok(!(await locked.text()).includes(view.digest));
      assert.equal((await fetch(url, { headers: { Authorization: "Bearer wrong-token" } })).status, 401);
      const received = await fetch(url, { headers });
      assert.equal(received.status, changeReview ? 200 : 404);
      assert.equal(received.headers.get("cache-control"), "no-store");
      if (changeReview) {
        assert.deepEqual(await received.json(), view);
        const asset = await fetch(base + "/agent-studio/deck.png");
        assert.equal(asset.headers.get("content-type"), "image/png");
        await asset.arrayBuffer();
        const post = await fetch(url, { headers, method: "POST", body: '{"start":true}' });
        assert.equal(post.status, 405);
        assert.equal(post.headers.get("allow"), "GET");
        assert.equal((await fetch(url + "?file=anything", { headers })).status, 400);
        const repeats = await Promise.all([fetch(url, { headers }), fetch(url, { headers })]);
        for (const reply of repeats) assert.deepEqual(await reply.json(), view);
      }
    } finally {
      await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
    }
  }
  assert.deepEqual((await kernel.getStatus()).jobs, before.jobs);
});
