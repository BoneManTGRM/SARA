// Opt-in fixture for the local GET-only preview or its HTTP tests on Node 24.
// The kernel imports TypeScript's syntax-kind constants even on a dashboard read.
// No typechecking, candidate evaluation or production runtime is supported here.
import { registerHooks } from "node:module";

if (!process.argv.some(arg => arg.endsWith("/preview-agent-studio.ts") || arg.endsWith(".test.ts"))) {
  throw Error("Select the isolated studio preview or a test file.");
}
const fixture = "export const SyntaxKind = new Proxy({}, { get: (_, key) => key });";
registerHooks({
  resolve(specifier, context, next) {
    if (specifier !== "typescript") return next(specifier, context);
    try { return next(specifier, context); }
    catch (error) {
      if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(fixture) };
    }
  },
});
