// The command line for the OpenAI bridge. All the logic (and what the tests cover) is in bridge.mjs.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { main } from "./bridge.mjs";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

process.exitCode = await main({
  argv: process.argv.slice(2),
  env: process.env,
  execArgv: process.execArgv,
  configText: readFileSync(here("./config.json"), "utf8"),
  stateDir: here("./.state"),
  fetch: globalThis.fetch,
  readBrief: (path) => readFileSync(path === "-" ? 0 : path, "utf8"),
  out: (s) => process.stdout.write(s + "\n"),
  err: (s) => process.stderr.write(s + "\n"),
});
