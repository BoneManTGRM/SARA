/** Recheck the actual rendered candidate and attack separate in-memory copies. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { digest } from "../scripts/change-review/contract.ts";
import { replayOrder, siteReplay, verifiedSample } from "../scripts/site-replay.ts";

const sample = await verifiedSample();
const html = readFileSync(".cache/site-replay/sara.html", "utf8");
assert.equal(html === siteReplay(sample), true, "Replay doesn't match the verified sample");
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script);
const hash = createHash("sha256").update(script).digest("base64");
assert.ok(html.includes("script-src 'sha256-" + hash + "'") && html.includes("connect-src 'none'"));
assert.ok(script.includes("const order=" + JSON.stringify(replayOrder(sample)) + ";"));
for (const term of [sample.base, sample.head, sample.taskId, sample.inputVersion, sample.digest,
  sample.snapshotDigest, sample.recordedAt, ...sample.files.flatMap(f => [f.path, ...f.tests])]) {
  if (term) assert.equal(html.includes(term), false, "Private field in site artifact");
}

// Exercise sequence validation even when the outer checksum has been recomputed.
const { snapshotDigest, ...body } = sample;
function reseal(overrides: object) {
  const value = { ...body, ...overrides };
  return { ...value, snapshotDigest: digest(value) };
}
for (const mutation of [
  { status: "FAIL" }, { head: sample.base }, { checks: sample.checks.slice(0, 3) },
  { metrics: { ...sample.metrics, externalActions: 1 } },
  { handoffs: sample.handoffs.map((h, i) => i === 2 ? { ...h, agent: "engineer" } : h) },
  { handoffs: sample.handoffs.map((h, i) => i === 1 ? { ...h, status: "FAIL" } : h) },
  { handoffs: [...sample.handoffs].reverse() },
]) assert.throws(() => siteReplay(reseal(mutation)), /Expected the verified original review sequence/);
assert.throws(() => siteReplay({ ...sample, snapshotDigest: "0".repeat(64) }), /Expected the verified/);
assert.equal(siteReplay(reseal({ extra: "DO_NOT_EXPORT", recordedAt: "DO_NOT_EXPORT" })) === html, true);
assert.equal(digest(body), snapshotDigest);
console.log("PASS verified build, CSP, private fields excluded, 8 invalid inputs rejected, original unchanged");
