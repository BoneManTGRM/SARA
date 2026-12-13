import {
  closeSync, constants, existsSync, fstatSync, fsyncSync, lstatSync, mkdirSync, openSync,
  readFileSync, renameSync, writeFileSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
import { digest } from "./contract.ts";

export function readJson(file: string, limit = 2_097_152): unknown {
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = fstatSync(fd);
    if (!info.isFile() || info.size > limit) throw Error("resource");
    try { return JSON.parse(readFileSync(fd, "utf8")); }
    catch { throw Error("missing-input"); }
  } finally { closeSync(fd); }
}

export function directory(taskId: string) {
  if (!/^[0-9a-f]{64}$/.test(taskId)) throw Error("implementation");
  let root = ".";
  for (const part of [".cache", "change-review", taskId]) {
    root += "/" + part;
    try { mkdirSync(root, { mode: 0o700 }); }
    catch (err) { if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err; }
    const info = lstatSync(root);
    if (!info.isDirectory() || info.uid !== process.getuid?.() || (info.mode & 0o022)) {
      throw Error("permission");
    }
  }
  return root;
}

// flock operates on the inherited open file description. The parent retains
// it until close or process death, with no stale PID or lock deletion race.
export async function exclusive<T>(dir: string, work: () => Promise<T>): Promise<T> {
  const fd = openSync(dir, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
  try {
    const result = spawnSync("flock", ["-w", "5", "3"], {
      stdio: ["ignore", "ignore", "ignore", fd], timeout: 6000,
    });
    if (result.error || result.status !== 0) throw Error(result.status === 1 ? "resource" : "tool");
    return await work();
  } finally { closeSync(fd); }
}

export function save(dir: string, name: string, value: unknown) {
  const temp = dir + "/." + randomUUID();
  const fd = openSync(temp, "wx", 0o600);
  try {
    writeFileSync(fd, JSON.stringify(value, null, 2) + "\n");
    fsyncSync(fd);
  } finally { closeSync(fd); }
  renameSync(temp, dir + "/" + name);
}

export function load(file: string): { present: boolean; value: unknown } {
  if (!existsSync(file)) return { present: false, value: null };
  try { return { present: true, value: readJson(file) }; }
  catch (error) {
    if (error instanceof Error && error.message === "missing-input") return { present: true, value: null };
    throw error;
  }
}

export function checkpoint<T>(file: string, version: string, expected: T) {
  const entry = load(file);
  if (!entry.present) return "missing";
  const valid = isDeepStrictEqual(entry.value, {
    fingerprint: digest([version, expected]), value: expected,
  });
  return valid ? "verified" : "invalid";
}
