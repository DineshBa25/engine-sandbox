import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { build, stop } from "esbuild";

const names = (await readdir("tests")).filter(name => name.endsWith(".test.ts")).sort();
// Node 24 skips tests in node_modules. Give concurrent runs their own chunks.
await mkdir(".cache", {recursive:true});
const outdir = await mkdtemp(".cache/simulator-tests-");
try {
  await build({
    entryPoints:names.map(name => "tests/"+name),
    platform:"node", format:"esm", bundle:true, splitting:true, packages:"external",
    sourcemap:true, outdir, outExtension:{".js":".mjs"},
  });
  // Release the compiler before building city scenes in the two test workers.
  await stop();
  const files = names.map(name => outdir+"/"+name.replace(/\.ts$/, ".mjs"));
  const result = spawnSync(process.execPath, [
    "--enable-source-maps", "--test", "--test-concurrency=2", ...process.argv.slice(2), ...files,
  ], {stdio:"inherit"});
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  await rm(outdir, {recursive:true, force:true});
}
