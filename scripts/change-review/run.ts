import { intake, unavailable } from "./contract.ts";
import { readJson } from "./state.ts";
import { classify, inspect, review } from "./workflow.ts";

async function run(args: string[]) {
  if (args.length !== 1 && !(args.length === 3 && args[1] === "--check")) throw Error("missing-input");
  const input = intake(readJson(args[0], 1024));
  return args.length === 3 ? inspect(input, args[2]) : review(input);
}

const result = await run(process.argv.slice(2)).catch(error => ({
  status: "BLOCKED", cause: classify(error), checks: unavailable(classify(error)),
}));
console.log(JSON.stringify(result, null, 2));
if (result.status !== "PASS") process.exitCode = 1;
