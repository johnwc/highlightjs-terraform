// Rebuilds into a temp folder and fails when src/languages/ differs from the fresh output.
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GENERATED_DIR, compile, render } from "./generated.mjs";

const outDir = mkdtempSync(join(tmpdir(), "hljs-terraform-check-"));
try {
  compile(outDir);
  const stale = [];
  for (const [name, expected] of Object.entries(render(outDir))) {
    const file = join(GENERATED_DIR, name);
    const actual = existsSync(file) ? readFileSync(file, "utf8") : null;
    if (actual !== expected) stale.push(`src/languages/${name}`);
  }
  if (stale.length > 0) {
    console.error(`Generated files are out of date: ${stale.join(", ")}`);
    console.error("Run `npm run build` and commit the result.");
    process.exitCode = 1;
  } else {
    console.log("Generated files are up to date.");
  }
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
