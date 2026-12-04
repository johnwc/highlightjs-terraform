// Copies the tsc output in build/ to src/languages/ with a generated-file header.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GENERATED_DIR, ROOT, render } from "./generated.mjs";

mkdirSync(GENERATED_DIR, { recursive: true });
for (const [name, content] of Object.entries(render(join(ROOT, "build")))) {
  writeFileSync(join(GENERATED_DIR, name), content);
  console.log(`wrote src/languages/${name}`);
}
