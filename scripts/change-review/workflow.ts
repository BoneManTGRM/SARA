import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { check } from "./check.ts";
import * as git from "./collect.ts";
import { plan } from "./plan.ts";
import { unavailable, causes, digest, type Cause, type Check, type Input, type Snapshot, type Status } from "./contract.ts";
import { checkpoint, directory, exclusive, load, readJson, save } from "./state.ts";

function identity(input: Input) {
  const sources = ["check.ts", "collect.ts", "contract.ts", "plan.ts", "run.ts",
    "state.ts", "workflow.ts", "../../src/canonical.ts"];
  const tool = digest(sources.map(path => readFileSync(new URL(path, import.meta.url), "utf8")));
  const inputVersion = digest([input, tool, process.version]);
  return { taskId: digest(["CR-1", inputVersion]), inputVersion };
}

export function classify(error: unknown): Cause {
  if (error instanceof Error && causes.includes(error.message as Cause)) return error.message as Cause;
  switch ((error as NodeJS.ErrnoException)?.code) {
    case "ENOENT": return "missing-input";
    case "EACCES": case "EPERM": case "ELOOP": return "permission";
    case "ENOSPC": case "ENOMEM": return "resource";
    default: return "environment";
  }
}

const passed = (checks: Check[]) => checks.every(c => c.status === "PASS");
const parts = ["changes", "tests"] as const;
type Handoff = {
  taskId: string; inputVersion: string; agent: string; artifact: string; evidence: string;
  status: Status; unresolvedIssues: string[]; nextAction: string;
};

// CLI supplies only validated input. The reader seam lets regression tests
// interrupt one branch without exposing a fault switch in the task format.
export async function review(input: Input, readers = { changes: git.changes, tests: git.tests }) {
  const start = performance.now();
  await git.validate(input);
  const ids = identity(input);
  const dir = directory(ids.taskId);
  return exclusive(dir, async () => {
    const handoffs: Handoff[] = [];
    const repairs: string[] = [];
    let collected = 0;
    let checks: Check[] = [];
    let reused = false;
    const note = (agent: string, artifact: string, evidence: string, nextAction: string,
      status: Status = "PASS", unresolvedIssues: string[] = []) => {
      handoffs.push({ ...ids, agent, artifact, evidence, status, unresolvedIssues, nextAction });
    };
    function record(status: Status, cause?: Cause) {
      const metrics = {
        reused, collected, repairs, elapsedMs: Math.round(performance.now() - start),
        maxRssKiB: process.resourceUsage().maxRSS, externalActions: 0, firstPass: !repairs.length && status === "PASS",
      };
      const result = { ...ids, status, checks: checks.length ? checks : unavailable(cause), metrics, ...(cause ? { cause } : {}) };
      save(dir, "run-" + randomUUID() + ".json", {
        ...result, at: new Date().toISOString(), handoffs,
      });
      return result;
    }
    function repair(reason: string) {
      if (repairs.length >= 2 || repairs.includes(reason)) throw Error("implementation");
      repairs.push(reason);
      note("reliability", "checkpoint", reason, "Reverify against both trees", "FAIL", ["integration"]);
    }

    try {
      note("orchestrator", "request", digest(input), "Compare revisions and index target tests in parallel");
      const previous = load(dir + "/report.json");
      // Every reuse first obtains fresh independent evidence, even on a cache hit.
      const truth = await git.trees(input);
      const verify = (candidate: unknown) => check(candidate, input, ids.inputVersion, truth);
      if (previous.present) {
        checks = verify(previous.value);
        if (passed(checks)) {
          reused = true;
          note("verifier", "report.json", digest(previous.value), "Reuse verified local brief");
        } else {
          repair("Stored report failed " + checks.filter(c => c.status === "FAIL").map(c => c.id).join(",") +
            ". Rebuild from independently rechecked components");
        }
      }

      if (!reused) {
        const stages = {
          changes: checkpoint(dir + "/changes.json", ids.inputVersion, truth.changes),
          tests: checkpoint(dir + "/tests.json", ids.inputVersion, truth.tests),
        };
        const invalid = parts.filter(part => stages[part] === "invalid");
        if (invalid.length) repair("Tree comparison invalidated " + invalid.join(",") + ". Recollect only missing or invalid parts");

        async function collect<K extends keyof Snapshot>(part: K, read: (task: Input) => Promise<Snapshot[K]>) {
          const file = part + ".json";
          const agent = part === "changes" ? "research" : "architect";
          if (stages[part] === "verified") {
            note(agent, file, "Revalidated " + digest(truth[part]), "Join components");
            return truth[part];
          }
          collected++;
          try {
            const data = await read(input);
            if (digest(data) !== digest(truth[part])) throw Error("integration");
            save(dir, file, { value: data, fingerprint: digest([ids.inputVersion, data]) });
            note(agent, file, digest(data), "Join components");
            return data;
          } catch (error) {
            note(agent, file, classify(error), "Preserve sibling and isolate failure", "BLOCKED", [classify(error)]);
            throw error;
          }
        }
        const [delta, inventory] = await Promise.allSettled([collect("changes", readers.changes), collect("tests", readers.tests)]);
        if (delta.status === "rejected" || inventory.status === "rejected") checks = [];
        if (delta.status === "rejected") throw delta.reason;
        if (inventory.status === "rejected") throw inventory.reason;
        const candidate = plan(input, ids.inputVersion, {
          changes: delta.value, tests: inventory.value,
        });
        note("engineer", "candidate", digest(candidate), "Verify inventory and suggested tests");
        checks = verify(candidate);
        if (!passed(checks)) throw Error("implementation");
        save(dir, "report.json", candidate);
      }
      const report = readJson(dir + "/report.json");
      checks = verify(report);
      if (!passed(checks)) throw Error("integration");
      note("verifier", "report.json", digest(report), "Deliver locally for owner review");
      note("orchestrator", "local review", "Only local delivery authorized", "Await owner decision on further action",
        "PASS", ["Application correctness and release approval unverified"]);
      return { ...record("PASS"), report, digest: digest(report) };
    } catch (error) {
      const cause = classify(error);
      const status = cause === "implementation" || cause === "integration" ? "FAIL" : "BLOCKED";
      note("reliability", "incomplete", cause, "Resolve cause before retry", status, [cause]);
      return record(status, cause);
    }
  });
}

export async function inspect(input: Input, file: string) {
  await git.validate(input);
  const ids = identity(input);
  const truth = await git.trees(input);
  const candidate = readJson(file);
  const checks = check(candidate, input, ids.inputVersion, truth);
  return passed(checks) ? { ...ids, status: "PASS", checks, digest: digest(candidate) }
    : { ...ids, status: "FAIL", checks, cause: "integration" };
}
