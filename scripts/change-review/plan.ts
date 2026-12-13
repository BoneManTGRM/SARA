import type { Change, Input, Report, Snapshot } from "./contract.ts";

// Named SARA integration seams augment exact filename matches. These are
// leads for a human reviewer, never a claim of reachability or coverage.
const seams: Record<string, [string, string[]]> = {
  "src/kernel.ts": ["Kernel authority and durable writes", ["policy", "recovery-kernel"]],
  "src/server.ts": ["Request validation and owner access", ["http", "second-brain-http"]],
  "src/project-report.ts": ["Report identity and unverified claims", ["project-report"]],
  "src/second-brain.ts": ["Project scope and evidence history", ["second-brain-answers", "second-brain-evaluation"]],
  "src/second-brain-ui.ts": ["Late replies and project switching", ["second-brain-ui-race"]],
  "src/dashboard.ts": ["Owner controls and layout", ["dashboard-script", "owner-dashboard-mobile-layout"]],
  "src/store.ts": ["Durable state and recovery", ["recovery-kernel"]],
  "constitution/constitution.v1.json": ["Protected rules require owner action", ["constitution-shape"]],
};

export function rule(path: string): [string, string[]] {
  if (Object.hasOwn(seams, path)) return seams[path]!;
  if (path.startsWith("tests/")) return ["Regression expectations", []];
  if (path.startsWith("docs/") || path.endsWith(".md")) return ["Documentation and claims", []];
  if (path.startsWith(".github/") || path === "railpack.json") return ["Automation and release triggers", []];
  if (/^(src|tgrm)\//.test(path)) return ["Implementation and callers", []];
  if (/^(scripts|proof)\//.test(path)) return ["Tooling and execution boundaries", []];
  return ["Manual impact assessment", []];
}

export function candidates(path: string): string[] {
  if (path.startsWith("tests/")) return [path];
  const stem = path.split("/").pop()!.replace(/\.[^.]+$/, "");
  return [...new Set([stem, ...rule(path)[1]])].map(name => "tests/" + name + ".test.ts").sort();
}

export function plan(input: Input, inputVersion: string, snapshot: Snapshot): Report {
  const available = new Set(snapshot.tests);
  const files = snapshot.changes.map(({ path, status }: Change) => ({
    path, status, area: rule(path)[0],
    tests: candidates(path).filter(test => available.has(test)),
  }));
  return {
    input, inputVersion, files,
    manualReview: files.filter(file => !file.tests.length).map(file => file.path),
    disposition: "OWNER_REVIEW_ONLY",
  };
}
