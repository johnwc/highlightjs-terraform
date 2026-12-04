import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createHljs } from "./support";

const DIR = join(import.meta.dirname, "markup", "terraform");
const cases = readdirSync(DIR)
  .filter((f) => f.endsWith(".txt") && !f.endsWith(".expect.txt"))
  .map((f) => f.replace(/\.txt$/, ""));

describe("markup", () => {
  const hljs = createHljs();

  it("has fixtures", () => {
    expect(cases.length).toBeGreaterThan(0);
  });

  it.each(cases)("%s", async (name) => {
    const code = readFileSync(join(DIR, `${name}.txt`), "utf8");
    const actual = hljs.highlight(code, { language: "terraform" }).value;
    await expect(actual).toMatchFileSnapshot(join(DIR, `${name}.expect.txt`));
  });
});
