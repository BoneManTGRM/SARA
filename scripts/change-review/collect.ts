import { execFile } from "node:child_process";
import { devNull } from "node:os";
import { promisify } from "node:util";
import type { Cause, Change, Input, Snapshot } from "./contract.ts";

const execute = promisify(execFile);
const sha = /^[0-9a-f]{40}$/;
const origin = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)BoneManTGRM\/SARA(?:\.git)?$/i;

// No shell, inherited Git overrides, interactive credentials, replacement objects
// or lazy network fetch. Never surface raw Git stderr or caller-supplied strings.
async function git(args: string[], failure: Cause = "dependency"): Promise<string> {
  try {
    const { stdout } = await execute("git", ["--no-pager", "--no-replace-objects", ...args], {
      timeout: 5000, killSignal: "SIGKILL", maxBuffer: 2 * 1024 * 1024, encoding: "utf8",
      env: {
        PATH: process.env.PATH, LC_ALL: "C", GIT_CONFIG_NOSYSTEM: "1",
        GIT_CONFIG_GLOBAL: devNull, GIT_ALLOW_PROTOCOL: "", GIT_NO_LAZY_FETCH: "1",
        GIT_TERMINAL_PROMPT: "0", GIT_OPTIONAL_LOCKS: "0",
      },
    });
    return stdout;
  } catch (err) {
    const { code, killed } = err as { code?: number | string; killed?: boolean };
    if (killed || code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") throw Error("resource");
    if (code === "ENOENT") throw Error("tool");
    if (code === "EACCES") throw Error("permission");
    if (args[0] === "merge-base" && code === 1) throw Error("assumption");
    throw Error(failure);
  }
}

function pinned(id: string): string {
  if (typeof id !== "string" || !sha.test(id)) throw Error("missing-input");
  return id;
}

export async function validate(input: Input): Promise<void> {
  const { base, head } = input;
  if (input.objective !== "change-review" || base === head) throw Error("assumption");
  if (await git(["rev-parse", "--show-toplevel"], "environment") !== process.cwd() + "\n")
    throw Error("environment");
  const remote = await git(["config", "--local", "--no-includes", "--get-all", "remote.origin.url"], "permission");
  if (!origin.test(remote.replace(/\r?\n$/, ""))) throw Error("permission");
  const types = await Promise.all([base, head].map(pinned).map(id => git(["cat-file", "-t", id], "missing-input")));
  if (types.some(type => type !== "commit\n")) throw Error("assumption");
  await git(["merge-base", "--is-ancestor", base, head]);
}

function safePath(path: string): string {
  if (!/^[A-Za-z0-9_./-]{1,220}$/.test(path) || path.split("/").some(s => !s || s === "." || s === ".."))
    throw Error("permission");
  return path;
}

function records(output: string): string[] {
  if (!output) return [];
  if (!output.endsWith("\0")) throw Error("tool");
  return output.slice(0, -1).split("\0");
}

export async function changes({ base, head }: Input): Promise<Change[]> {
  const fields = records(await git(["diff-tree", "-r", "--no-commit-id", "--no-renames",
    "--no-ext-diff", "--no-textconv", "--ignore-submodules=none", "--name-status", "-z",
    pinned(base), pinned(head), "--"]));
  if (fields.length > 600) throw Error("resource");
  const result: Change[] = [];
  for (let i = 0; i < fields.length; i += 2) {
    const status = fields[i];
    if (!/^[AMDT]$/.test(status) || !fields[i + 1]) throw Error("tool");
    result.push({ path: safePath(fields[i + 1]), status: status as Change["status"] });
  }
  return result.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

export async function tests({ head }: Input): Promise<string[]> {
  // Non-recursive directory listing matches the repository's tests/*.test.ts glob.
  const entries = records(await git(["ls-tree", "-z", pinned(head), "--", "tests/"]));
  return entries.filter(line => /^100(?:644|755) blob [0-9a-f]{40}\ttests\/[^/]+\.test\.ts$/.test(line))
    .map(line => safePath(line.slice(line.indexOf("\t") + 1))).sort();
}

async function snapshot(id: string): Promise<Map<string, string>> {
  const tree = new Map<string, string>();
  for (const line of records(await git(["ls-tree", "-rz", pinned(id), "--"]))) {
    const tab = line.indexOf("\t");
    if (tab < 0) throw Error("tool");
    tree.set(safePath(line.slice(tab + 1)), line.slice(0, tab));
  }
  return tree;
}

// Verification never consumes the producer's diff or test inventory. Compare
// object identities and modes, including executable-bit and file-type changes.
export async function trees({ base, head }: Input): Promise<Snapshot> {
  const [before, after] = await Promise.all([snapshot(base), snapshot(head)]);
  const result: Change[] = [];
  for (const path of [...new Set([...before.keys(), ...after.keys()])].sort()) {
    const left = before.get(path), right = after.get(path);
    if (left === right) continue;
    const status = !left ? "A" : !right ? "D" : left.slice(0, 3) !== right.slice(0, 3) ? "T" : "M";
    result.push({ path, status });
    if (result.length > 300) throw Error("resource");
  }
  const inventory = [...after.keys()].filter(path =>
    /^tests\/[^/]+\.test\.ts$/.test(path) && after.get(path)!.startsWith("100"));
  return { changes: result, tests: inventory.sort() };
}
