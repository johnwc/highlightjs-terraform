import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import vm from "node:vm";
import hljsCore from "highlight.js/lib/core";
import type { HLJSApi, LanguageFn } from "highlight.js";
import { describe, expect, it } from "vitest";
import { createHljs } from "./support";

const ROOT = join(import.meta.dirname, "..");
const sample = readFileSync(join(ROOT, "test", "markup", "terraform", "mixed.txt"), "utf8");
const expected = createHljs().highlight(sample, { language: "terraform" }).value;

describe("shipped files", () => {
  it("the generated module highlights like the TypeScript source", async () => {
    const mod = await import(pathToFileURL(join(ROOT, "src", "languages", "terraform.js")).href);
    const hljs = hljsCore.newInstance();
    hljs.registerLanguage("terraform", mod.default as LanguageFn);
    expect(hljs.highlight(sample, { language: "terraform" }).value).toBe(expected);
  });

  it("dist/terraform.min.js registers itself on the browser build's global hljs", () => {
    const browserBuild = createRequire(import.meta.url).resolve("@highlightjs/cdn-assets/highlight.min.js");
    const context = vm.createContext({});
    vm.runInContext(readFileSync(browserBuild, "utf8"), context);
    vm.runInContext(readFileSync(join(ROOT, "dist", "terraform.min.js"), "utf8"), context);
    const hljs = context.hljs as HLJSApi;
    expect(hljs.getLanguage("tf")?.name).toBe("Terraform");
    expect(hljs.highlight(sample, { language: "terraform" }).value).toBe(expected);
  });

  it("dist/terraform.es.min.js default-exports the language function", async () => {
    const mod = await import(pathToFileURL(join(ROOT, "dist", "terraform.es.min.js")).href);
    const hljs = hljsCore.newInstance();
    hljs.registerLanguage("terraform", mod.default as LanguageFn);
    expect(hljs.highlight(sample, { language: "terraform" }).value).toBe(expected);
  });
});
