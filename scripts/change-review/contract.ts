import { canonicalJson, sha256 } from "../../src/canonical.ts";

export type Input = { objective: "change-review"; base: string; head: string };
export type Change = { path: string; status: "A" | "M" | "D" | "T" };
export type Snapshot = { changes: Change[]; tests: string[] };
export type Entry = Change & { area: string; tests: string[] };
export type Report = {
  input: Input;
  inputVersion: string;
  files: Entry[];
  manualReview: string[];
  disposition: "OWNER_REVIEW_ONLY";
};
export const causes = [
  "assumption", "missing-input", "implementation", "dependency", "environment",
  "tool", "resource", "permission", "integration",
] as const;
export type Cause = typeof causes[number];
export type Status = "PASS" | "FAIL" | "BLOCKED" | "UNVERIFIED";
export type Check = {
  id: "binding" | "inventory" | "plan" | "delivery";
  status: Status;
  reason: string;
  evidence: string;
};
export const digest = (data: unknown) => sha256(canonicalJson(data));

export function intake(value: unknown): Input {
  if (!value || typeof value !== "object" ||
      Object.keys(value).length !== 3 || !["base", "head", "objective"].every(k => Object.hasOwn(value, k))) throw Error("missing-input");
  const { objective, base, head } = value as Input;
  if (objective !== "change-review" || base === head ||
      ![base, head].every(x => typeof x === "string" && /^[a-f0-9]{40}$/.test(x))) {
    throw Error("assumption");
  }
  return { objective, base, head };
}

export function unavailable(cause?: Cause): Check[] {
  const gates = ["binding", "inventory", "plan", "delivery"] as const;
  return gates.map(id => ({
    id, status: "BLOCKED", reason: "No verified candidate", evidence: cause ?? "integration",
  }));
}
