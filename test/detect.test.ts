import { readFileSync } from "node:fs";
import { join } from "node:path";
import hljs from "highlight.js/lib/common";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import terraform from "../src/terraform";

const sample = readFileSync(join(import.meta.dirname, "detect", "terraform", "default.txt"), "utf8");

// Small invented snippets in other common languages that terraform must not take over.
const OTHERS: Record<string, string> = {
  json: '{\n  "name": "acme",\n  "enabled": true,\n  "count": 3,\n  "tags": ["example", null]\n}\n',
  yaml: "name: acme\nenabled: true\nitems:\n  - example\n  - other\n",
  bash: '#!/bin/bash\nfor f in *.txt; do\n  echo "file: ${f}"\ndone\n',
  css: "body {\n  color: #333;\n  margin: 0 auto;\n}\n.acme > a:hover {\n  color: red;\n}\n",
  javascript: 'import { greet } from "./example.js";\nconst name = `acme-${greet()}`;\nmodule.exports = { name };\n',
  python: 'class Example:\n    def __init__(self, name):\n        self.name = name\n\n    def greet(self):\n        return f"hello {self.name}"\n',
  ini: "[acme]\nname = example\nenabled = true\n",
};

describe("auto-detection", () => {
  const before: Record<string, string | undefined> = {};

  beforeAll(() => {
    for (const [lang, code] of Object.entries(OTHERS)) before[lang] = hljs.highlightAuto(code).language;
    hljs.registerLanguage("terraform", terraform);
  });

  afterAll(() => {
    hljs.unregisterLanguage("terraform");
  });

  it("picks terraform for the detect sample among the common languages", () => {
    expect(hljs.highlightAuto(sample).language).toBe("terraform");
  });

  it.each(Object.keys(OTHERS))("does not change the detected language of a %s snippet", (lang) => {
    expect(hljs.highlightAuto(OTHERS[lang]).language).toBe(before[lang]);
  });
});
