import { isDeepStrictEqual as same } from "node:util";
import { digest, type Check, type Input, type Report, type Snapshot } from "./contract.ts";
import { rule } from "./plan.ts";

// Derive expected associations from regular target tree entries rather than
// accepting a planner's paths, its digest or any embedded verification flags.
export function check(value: unknown, input: Input, version: string, truth: Snapshot): Check[] {
  const candidate = value as Partial<Report> | null;
  const files = Array.isArray(candidate?.files) ? candidate.files : [];
  const found = files.map(file => ({ path: file?.path, status: file?.status }));
  const expected = truth.changes.map(change => {
    const [area, related] = rule(change.path);
    const basename = change.path.slice(change.path.lastIndexOf("/") + 1);
    const dot = basename.lastIndexOf(".");
    const names = new Set([dot < 0 ? basename : basename.slice(0, dot), ...related]);
    const tests = truth.tests.filter(path => change.path.startsWith("tests/")
      ? path === change.path : names.has(path.slice("tests/".length, -".test.ts".length)));
    return { ...change, area, tests };
  });
  const manualReview = expected.filter(x => x.tests.length === 0).map(x => x.path);
  const reference: Report = {
    input, inputVersion: version, files: expected, manualReview, disposition: "OWNER_REVIEW_ONLY",
  };
  function gate(id: Check["id"], ok: boolean, reason: string, evidence: unknown): Check {
    return { id, status: ok ? "PASS" : "FAIL", reason: reason + (ok ? " matched" : " mismatch"),
      evidence: "expected sha256 " + digest(evidence) };
  }
  return [
    gate("binding", same(candidate?.input, input) && candidate?.inputVersion === version,
      "Pinned request and tool version", version),
    gate("inventory", same(found, truth.changes), "Git tree delta", truth.changes),
    gate("plan", same(files, expected) && same(candidate?.manualReview, manualReview),
      "Review areas, target tests and unmatched files", expected),
    gate("delivery", same(value, reference), "Exact review-only report", reference),
  ];
}
