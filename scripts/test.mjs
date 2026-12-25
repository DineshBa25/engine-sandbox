import { readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { build } from "esbuild";

// Keep DOM shims isolated per suite and cap concurrent city builds on laptops.
const names=(await readdir("tests")).filter(n=>n.endsWith(".test.ts")).sort();
// Node 24 excludes node_modules from test discovery, even for explicit paths.
const outdir=".cache/simulator-tests";
await build({
  entryPoints:names.map(n=>"tests/"+n),
  platform:"node",bundle:true,sourcemap:true,
  outdir,outExtension:{".js":".cjs"},
});
const files=names.map(n=>outdir+"/"+n.replace(/\.ts$/,".cjs"));
const result=spawnSync(process.execPath,["--enable-source-maps","--test","--test-concurrency=2",...process.argv.slice(2),...files],{stdio:"inherit"});
if(result.error) throw result.error;
process.exitCode=result.status??1;
