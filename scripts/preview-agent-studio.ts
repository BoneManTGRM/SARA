/** Local, short-lived GET-only preview of SARA's authenticated owner surface.
 * Never starts main.ts, a worker, or a job from a web request. */
import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, opendirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { review, inspect } from "./change-review/workflow.ts";
import { readJson } from "./change-review/state.ts";
import { intake, type Check } from "./change-review/contract.ts";
import { changeReviewView, type ChangeReviewView } from "../src/change-review-view.ts";
import { isDeepStrictEqual } from "node:util";
import { pathToFileURL } from "node:url";
import { sha256 } from "../src/canonical.ts";

type Verification = {
  status: string; taskId: string; inputVersion: string; checks: Check[]; digest?: string;
};

/** Read one bounded receipt at a time. A new run's timing and cache use must
 * never be attributed to the original run represented by the replay. */
export function selectReviewSnapshot(
  dir: string, result: Verification & { report: unknown }, checked: Verification,
): ChangeReviewView {
  if (result.status !== "PASS" || checked.status !== "PASS" || !checked.digest
      || checked.digest !== result.digest || checked.taskId !== result.taskId
      || checked.inputVersion !== result.inputVersion || !isDeepStrictEqual(checked.checks, result.checks))
    throw Error("Report failed recheck");

  let best: { key: string; snapshot: ChangeReviewView } | undefined;
  const entries = opendirSync(dir);
  try {
    for (let file = entries.readSync(); file; file = entries.readSync()) {
      if (!file.isFile() || !/^run-[a-f0-9-]+\.json$/.test(file.name)) continue;
      try {
        const item = readJson(join(dir, file.name), 32 * 1024) as Verification & {
          at: string; metrics: { reused: boolean }; handoffs: unknown;
        };
        // CR-1 records its report digest in delivery evidence and verifier
        // handoffs. The view validates both against the rechecked report.
        if (item.status !== "PASS" || item.taskId !== result.taskId || item.inputVersion !== result.inputVersion
            || (item.digest !== undefined && item.digest !== checked.digest)
            || !isDeepStrictEqual(item.checks, checked.checks) || typeof item.at !== "string") continue;
        // Canonical UTC timestamps sort chronologically. Filename breaks ties
        // between receipts with identical millisecond timestamps.
        const key = (item.metrics.reused ? "1" : "0") + item.at + file.name;
        if (best && best.key <= key) continue;
        const snapshot = changeReviewView({
          taskId: item.taskId, inputVersion: item.inputVersion, status: item.status, checks: item.checks,
          metrics: item.metrics, report: result.report, digest: checked.digest,
        }, item.handoffs, item.at);
        best = { key, snapshot };
      } catch {
        // Isolate broken, oversized or incomplete receipts without leaking contents.
        continue;
      }
    }
  } finally { entries.closeSync(); }
  if (!best) throw Error("No verified receipt");
  return best.snapshot;
}

async function preview() {
  const input = intake(readJson(process.argv[2] ?? "tasks/pr-200.json", 1024));
  const result = await review(input);
  if (result.status !== "PASS" || !("report" in result)) throw Error("Review failed");
  const dir = join(".cache/change-review", result.taskId);
  const checked = await inspect(input, join(dir, "report.json"));
  const snapshot = selectReviewSnapshot(dir, result, checked);
  const { SaraKernel } = await import("../src/kernel.ts");
  const { createSaraServer } = await import("../src/server.ts");
  mkdirSync(".cache",{recursive:true,mode:0o700});
  const root = mkdtempSync(".cache/agent-studio-");
  const owner = randomBytes(32).toString("hex");
  const ownerTokenSha256 = sha256(owner);
  const accessFile = join(root, "access");
  writeFileSync(accessFile, owner, { mode:0o600, flag:"wx" });
  process.once("exit",()=>rmSync(accessFile,{force:true}));
  const kernel = await SaraKernel.boot({ stateDirectory:join(root,"state"),ownerTokenSha256 });
  const server = createSaraServer(kernel,{ownerTokenSha256,productMode:"second_brain",jevDisabled:true,changeReview:snapshot});
  const routes = server.listeners("request");
  server.removeAllListeners("request");
  server.on("request",(req,res)=>{
    if(req.method!=="GET" || !/^127\.0\.0\.1:\d+$/.test(req.headers.host??"")){
      res.writeHead(405,{"cache-control":"no-store"});res.end();return;
    }
    for(const route of routes)route.call(server,req,res);
  });
  server.listen(0,"127.0.0.1",()=>{
    const address=server.address();
    if(!address||typeof address==="string")throw Error("Invalid listener");
    console.log(JSON.stringify({url:"http://127.0.0.1:"+address.port,root}));
  });
  const stop=()=>{server.close();server.closeAllConnections();};
  setTimeout(stop,20*60_000).unref();
  process.once("SIGTERM",stop);
  process.once("SIGINT",stop);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await preview();
