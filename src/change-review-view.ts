import { digest, intake, type Check, type Entry, type Report } from "../scripts/change-review/contract.ts";
import { rule } from "../scripts/change-review/plan.ts";

const validated = new WeakSet<object>();
const gates = ["binding", "inventory", "plan", "delivery"] as const;
const assignments = new Map([
  ["request", "orchestrator"], ["changes.json", "research"], ["tests.json", "architect"],
  ["candidate", "engineer"], ["checkpoint", "reliability"], ["report.json", "verifier"],
  ["local review", "orchestrator"],
]);

function requireValid(condition: unknown): asserts condition {
  if (!condition) throw Error("Invalid local review snapshot.");
}

function safePath(path: string) {
  requireValid(typeof path === "string" && /^[A-Za-z0-9_./-]{1,220}$/.test(path)
    && path.split("/").every(part => part && part !== "." && part !== ".."));
  return path;
}

function fileView({ path, status, area, tests }: Entry) {
  safePath(path);
  requireValid(typeof status === "string" && /^[AMDT]$/.test(status) && area === rule(path)[0]);
  requireValid(Array.isArray(tests) && tests.length <= 3);
  const names = tests.map(name => {
    requireValid(/^tests\/[^/]+\.test\.ts$/.test(safePath(name)));
    return name;
  });
  return Object.freeze({ path, status, area, tests: Object.freeze(names) });
}

/**
 * Host preparation only. Bind a trusted, freshly checked CR-1 result to its
 * matching local receipt. The view is not a replacement for CLI Git verification.
 * No source text, errors, arbitrary annotations or private run logs go to HTTP.
 */
export function changeReviewView(result: unknown, handoffs: unknown, recordedAt: string | null = null) {
  if (recordedAt !== null) {
    requireValid(typeof recordedAt === "string" && recordedAt.length === 24
      && Number.isFinite(Date.parse(recordedAt)) && new Date(recordedAt).toISOString() === recordedAt);
  }
  const run = result as {
    taskId: string; inputVersion: string; digest: string; status: string; report: Report; checks: Check[];
    metrics: { elapsedMs: number; maxRssKiB: number; collected: number; reused: boolean;
      firstPass: boolean; externalActions: number; repairs: string[] };
  };
  requireValid(run?.status === "PASS" && run.report?.disposition === "OWNER_REVIEW_ONLY");
  const { taskId, inputVersion, report, metrics } = run;
  const input = intake(report.input);
  requireValid(typeof inputVersion === "string" && /^[0-9a-f]{64}$/.test(inputVersion)
    && taskId === digest(["CR-1", inputVersion]) && report.inputVersion === inputVersion);
  requireValid(Array.isArray(report.files) && report.files.length <= 300);
  const files = Object.freeze(report.files.map(fileView));
  requireValid(files.every((f, i) => !i || f.path > files[i - 1].path));
  const manualReview = Object.freeze(files.filter(f => !f.tests.length).map(f => f.path));
  const expected = digest({ input, inputVersion, files, manualReview, disposition: report.disposition });
  requireValid(expected === run.digest && digest(report) === expected);
  const changeDigest = digest(files.map(({ path, status }) => ({ path, status })));
  const evidence = [digest(inputVersion), changeDigest, digest(files), expected];
  requireValid(Array.isArray(run.checks) && run.checks.length === gates.length);
  const checks = Object.freeze(gates.map((id, i) => {
    const check = run.checks[i];
    requireValid(check?.id === id && check.status === "PASS" && check.evidence === "expected sha256 " + evidence[i]);
    return Object.freeze({ id, status: "PASS" as const });
  }));

  requireValid(metrics?.externalActions === 0 && Array.isArray(metrics.repairs) && metrics.repairs.length <= 2);
  const { elapsedMs, maxRssKiB, collected, reused, firstPass } = metrics;
  requireValid([elapsedMs, maxRssKiB, collected].every(n => Number.isSafeInteger(n) && n >= 0)
    && collected <= 2 && typeof reused === "boolean" && firstPass === !metrics.repairs.length);
  requireValid(Array.isArray(handoffs) && handoffs.length >= 3 && handoffs.length <= 8);
  let collectedParts = 0, repairCount = 0;
  const steps = handoffs.map(item => {
    const { agent, artifact, status } = item as {agent: string; artifact: string; status: string};
    requireValid(item.taskId === taskId && item.inputVersion === inputVersion
      && assignments.has(artifact) && assignments.get(artifact) === agent
      && status === (artifact === "checkpoint" ? "FAIL" : "PASS"));
    if (artifact === "report.json" || artifact === "candidate") requireValid(item.evidence === expected);
    if (artifact === "checkpoint") {
      requireValid(typeof item.evidence === "string" && item.evidence === metrics.repairs[repairCount++]);
    }
    if (artifact === "changes.json" || artifact === "tests.json") {
      requireValid(typeof item.evidence === "string" && /^(?:Revalidated )?[a-f0-9]{64}$/.test(item.evidence));
      if (!item.evidence.startsWith("Revalidated ")) collectedParts++;
      if (artifact === "changes.json") requireValid(item.evidence.endsWith(changeDigest));
    }
    return Object.freeze({ agent, artifact, status });
  });
  requireValid(collectedParts === collected && repairCount === metrics.repairs.length
    && steps[0].artifact === "request" && handoffs[0].evidence === digest(input)
    && steps.at(-2)?.artifact === "report.json" && steps.at(-1)?.artifact === "local review");
  const middle = steps.slice(1, -2).map(s => s.artifact);
  if (reused) {
    requireValid(middle.length === 1 && middle[0] === "report.json" && !collected && firstPass);
  } else {
    const parts = middle.slice(metrics.repairs.length);
    requireValid(middle.slice(0, metrics.repairs.length).every(name => name === "checkpoint")
      && parts.length === 3 && parts[2] === "candidate"
      && parts.includes("changes.json") && parts.includes("tests.json"));
  }
  const projection = {
    base: input.base, head: input.head, taskId, inputVersion, digest: expected, recordedAt, status: "PASS" as const,
    disposition: report.disposition, files, manualReview, checks, handoffs: Object.freeze(steps),
    metrics: Object.freeze({ elapsedMs, maxRssKiB, collected, reused, firstPass,
      externalActions: 0 as const, repairs: metrics.repairs.length }),
  };
  const view = Object.freeze({ ...projection, snapshotDigest: digest(projection) });
  validated.add(view);
  return view;
}

export type ChangeReviewView = ReturnType<typeof changeReviewView>;

/** Call only after owner authentication. No disk, network or executable inputs. */
export function changeReviewResponse(method: string | undefined, url: URL, view?: ChangeReviewView) {
  if (!view || !validated.has(view) || url.pathname !== "/api/second-brain/change-review")
    return { status: 404, body: { error: "Local review unavailable." } };
  if (method !== "GET") return { status: 405, body: { error: "Read only." } };
  if (url.search) return { status: 400, body: { error: "This review accepts no parameters." } };
  return { status: 200, body: view };
}
