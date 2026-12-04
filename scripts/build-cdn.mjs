// Builds dist/terraform.min.js and dist/terraform.es.min.js with highlight.js's own CDN build.
// It clones highlight.js at a pinned tag into a temp folder, places this grammar under extra/, and runs `build.js -t cdn`.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./generated.mjs";

const HLJS_REPO = "https://github.com/highlightjs/highlight.js.git";
const HLJS_TAG = "11.12.0";
const HLJS_COMMIT = "f7f7d3803bd898e37c017ffb881317f0cde04a70";
const OUTPUTS = ["terraform.min.js", "terraform.es.min.js"];

function run(command, args, cwd) {
  console.log(`$ ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, {
    cwd,
    stdio: ["ignore", "inherit", "inherit"],
    shell: process.platform === "win32",
  });
  if (result.status !== 0) throw new Error(`${command} exited with ${result.status}`);
}

function capture(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`${command} exited with ${result.status}`);
  return result.stdout.trim();
}

const source = join(ROOT, "src", "languages", "terraform.js");
if (!existsSync(source)) throw new Error("src/languages/terraform.js is missing. Run `npm run build` first.");

const work = mkdtempSync(join(tmpdir(), "hljs-terraform-cdn-"));
try {
  const hljsDir = join(work, "highlight.js");
  run("git", ["-c", "advice.detachedHead=false", "clone", "--quiet", "--depth", "1", "--branch", HLJS_TAG, HLJS_REPO, hljsDir], work);
  const head = capture("git", ["rev-parse", "HEAD"], hljsDir);
  if (head !== HLJS_COMMIT) throw new Error(`highlight.js ${HLJS_TAG} resolved to ${head}, expected ${HLJS_COMMIT}`);

  run("npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], hljsDir);

  // Only the grammar and its detect sample are copied, so the build does not pick up the .d.ts file.
  const extra = join(hljsDir, "extra", "highlightjs-terraform");
  mkdirSync(join(extra, "src", "languages"), { recursive: true });
  mkdirSync(join(extra, "test", "detect", "terraform"), { recursive: true });
  copyFileSync(source, join(extra, "src", "languages", "terraform.js"));
  copyFileSync(
    join(ROOT, "test", "detect", "terraform", "default.txt"),
    join(extra, "test", "detect", "terraform", "default.txt"),
  );

  run(process.execPath, ["tools/build.js", "-t", "cdn"], hljsDir);

  mkdirSync(join(ROOT, "dist"), { recursive: true });
  for (const name of OUTPUTS) {
    const built = join(extra, "dist", name);
    if (!existsSync(built)) throw new Error(`highlight.js did not produce ${name}`);
    copyFileSync(built, join(ROOT, "dist", name));
    console.log(`wrote dist/${name}`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
