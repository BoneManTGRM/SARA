// Compare empty state and verified replay in private, disposable local Git
// directories. Use the same commit objects without copying or checking out code.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { intake } from "../scripts/change-review/contract.ts";
import { validate } from "../scripts/change-review/collect.ts";

const pr200 = intake(JSON.parse(readFileSync("tasks/pr-200.json", "utf8")));
const pr198 = intake({ ...pr200, base: "13ad90b580faa3e4e9ca07764fd34c0540b8d4b9", head: pr200.base });
const env = { PATH: process.env.PATH, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", args, { cwd, env, timeout: 5000, encoding: "utf8" });
const objects = git(".", "rev-parse", "--path-format=absolute", "--git-path", "objects");
const cli = resolve("scripts/change-review/run.ts");
const samples = [];
for (const input of [pr200, pr198]) {
  await validate(input);
  mkdirSync(".cache", { recursive: true, mode: 0o700 });
  for (let pair = 1; pair <= 5; pair++) {
    const cwd = mkdtempSync(".cache/review-bench-");
    try {
      git(cwd, "init", "--quiet", "--template=");
      git(cwd, "remote", "add", "origin", "https://github.com/BoneManTGRM/SARA.git");
      mkdirSync(join(cwd, ".git/objects/info"), { recursive: true });
      writeFileSync(join(cwd, ".git/objects/info/alternates"), objects);
      writeFileSync(join(cwd, "task.json"), JSON.stringify(input));
      const run = () => {
        const start = performance.now();
        const result = JSON.parse(execFileSync(process.execPath, ["--experimental-strip-types", cli, "task.json"],
          { cwd, env, timeout: 30_000, encoding: "utf8" }));
        assert.equal(result.status, "PASS");
        return { result, wall: Math.round(performance.now() - start) };
      };
      const cold = run(), replay = run();
      assert.deepEqual(cold.result.report, replay.result.report);
      assert.equal(cold.result.digest, replay.result.digest);
      assert.deepEqual([cold.result.metrics.collected, replay.result.metrics.collected], [2, 0]);
      samples.push({ head: input.head, pair, digest: cold.result.digest,
        cold: { ...cold.result.metrics, wallMs: cold.wall }, replay: { ...replay.result.metrics, wallMs: replay.wall } });
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }
}
console.log(JSON.stringify(samples, null, 2));
