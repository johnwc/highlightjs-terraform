import { describe, expect, it } from "vitest";
import { createHljs } from "./support";

describe("aliases", () => {
  const hljs = createHljs();
  const code = 'resource "acme_thing" "example" {\n  name = var.name\n}\n';

  it("names the language Terraform", () => {
    expect(hljs.getLanguage("terraform")?.name).toBe("Terraform");
  });

  it.each(["tf", "hcl"])("resolves the %s alias to terraform", (alias) => {
    expect(hljs.getLanguage(alias)).toBe(hljs.getLanguage("terraform"));
    expect(hljs.highlight(code, { language: alias }).value).toBe(
      hljs.highlight(code, { language: "terraform" }).value,
    );
  });
});
