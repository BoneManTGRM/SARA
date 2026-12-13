/** Build the display-only Studio replay in SARA. This command never publishes. */
import { createHash, randomUUID } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { digest, intake } from "./change-review/contract.ts";
import { readJson } from "./change-review/state.ts";
import { review, inspect } from "./change-review/workflow.ts";
import { selectReviewSnapshot } from "./preview-agent-studio.ts";
import type { ChangeReviewView } from "../src/change-review-view.ts";
import { studioAsset } from "../src/agent-studio.ts";

const sample = intake({
  objective: "change-review",
  base: "5b6180a4351405b17213afc708fedb8583c05c12",
  head: "dcfb6ac3df4bc02ffeaf8c1ef566c619e1e0d630",
});
const steps = [
  ["orchestrator", "request"], ["research", "changes.json"], ["architect", "tests.json"],
  ["engineer", "candidate"], ["verifier", "report.json"], ["orchestrator", "local review"],
];

/** Only the six step indexes can cross the boundary, never receipt strings.
 * The input comes from the freshly rechecked local workflow below. */
export function replayOrder(view: ChangeReviewView) {
  const { snapshotDigest, ...body } = view;
  const gates = ["binding", "inventory", "plan", "delivery"];
  const order = view.handoffs.map(h => steps.findIndex(([agent, artifact]) =>
    h.status === "PASS" && h.agent === agent && h.artifact === artifact));
  if (digest(body) !== snapshotDigest || view.status !== "PASS" || view.disposition !== "OWNER_REVIEW_ONLY"
      || view.base !== sample.base || view.head !== sample.head || view.metrics.externalActions !== 0
      || !view.metrics.firstPass || view.metrics.repairs !== 0 || view.metrics.reused
      || view.checks.length !== gates.length || !gates.every((id, i) =>
        view.checks[i]?.id === id && view.checks[i]?.status === "PASS")
      || !["012345", "021345"].includes(order.join("")) || order.length !== steps.length)
    throw Error("Expected the verified original review sequence");
  return order;
}

export async function verifiedSample() {
  const input = intake(readJson("tasks/pr-200.json", 1024));
  if (digest(input) !== digest(sample)) throw Error("Wrong review sample");
  const result = await review(input);
  if (result.status !== "PASS" || !("report" in result)) throw Error("Review failed");
  const dir = join(".cache/change-review", result.taskId);
  const checked = await inspect(input, join(dir, "report.json"));
  return selectReviewSnapshot(dir, result, checked);
}

export function siteReplay(view: ChangeReviewView) {
  const order = replayOrder(view);
  const read = (file: string) => readFileSync(new URL("../src/agent-studio/" + file, import.meta.url), "utf8");
  const script = ["crew", "skyline", "sara", "network", "inspector-frame", "playback", "replay"]
    .map(name => read(name + ".js")).join("\n").replace("/* sequence */[]", JSON.stringify(order));
  const js = "(()=>{\n" + script + "\n})();";
  const hash = createHash("sha256").update(js).digest("base64");
  const css = ["studio", "inspector", "replay"].map(name => read(name + ".css")).join("\n");
  const stage = read("stage.html").replace("/agent-studio/deck.png", () =>
    "data:image/png;base64," + studioAsset().toString("base64"));
  return read("replay.html").replace("__HASH__", () => hash)
    .replace("/* styles */", () => css)
    .replace("/* playback */", () => js)
    .replace("<!-- stage -->", () => stage);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const build = process.argv.length === 3 && process.argv[2] === "--build";
  if (process.argv.length > 2 && !build) throw Error("Usage: site-replay.ts [--build]");
  const html = siteReplay(await verifiedSample());
  if (build) {
    // The workflow already validated the parent cache. Never truncate the last
    // complete replay if the next build fails, or follow an output symlink.
    const dir = ".cache/site-replay";
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const info = lstatSync(dir);
    if (!info.isDirectory() || info.uid !== process.getuid?.() || (info.mode & 0o022))
      throw Error("Unsafe replay directory");
    const tmp = join(dir, randomUUID() + ".tmp");
    const target = join(dir, "sara.html");
    writeFileSync(tmp, html, { flag: "wx", mode: 0o600 });
    renameSync(tmp, target);
    console.log(target, createHash("sha256").update(html).digest("hex"));
  } else {
    process.stdout.write(html);
  }
}
