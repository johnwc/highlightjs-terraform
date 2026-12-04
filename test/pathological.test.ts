import { describe, expect, it } from "vitest";
import { createHljs } from "./support";

// Each builder returns a hostile input of roughly n units.
const BUILDERS: Record<string, (n: number) => string> = {
  "long line of quotes": (n) => '"'.repeat(n),
  "repeated interpolation openers": (n) => "${".repeat(n),
  "deeply nested strings": (n) => 'x = "' + '${"'.repeat(n),
  "repeated directive openers": (n) => "%{".repeat(n),
  "nested braces in a template": (n) => 'x = "${' + "{".repeat(n),
  "nested braces in an object": (n) => "x = " + "{".repeat(n),
  "nested conditionals": (n) => "x = { a = " + "b ? (".repeat(n),
  "unterminated heredoc": (n) => "x = <<EOF\n" + "line ${var.a} %{ if b }\n".repeat(n),
  "many heredoc openers": (n) => "<<EOF\n".repeat(n),
  "unterminated block comment": (n) => "/* " + "text ".repeat(n),
  "unterminated template lines": (n) => 'x = "${a\n' + "  b c\n".repeat(n),
  "long identifier": (n) => "a".repeat(n),
  "long dashed identifier": (n) => "a-".repeat(n),
  "many calls": (n) => "a(".repeat(n),
  "many assignments": (n) => "a=".repeat(n),
  "many block labels": (n) => ("resource" + ' "a"'.repeat(n) + "\n").repeat(5),
  "long reference": (n) => "data." + "a-".repeat(n),
  "many dotted numbers": (n) => "1.".repeat(n),
  "many short lines": (n) => "a = 1\n".repeat(n),
  "many escaped quotes": (n) => '\\"'.repeat(n),
  "many bare block headers": (n) => "word word {\n".repeat(n),
  "conditional for heads": (n) => "x = {" + "for k in c ? a : b :".repeat(n),
  "many open parentheses": (n) => "(\n".repeat(n),
  "many open brackets": (n) => "[\n".repeat(n),
  "unbalanced template braces": (n) => 'x = "${ {{{{ a }}"\n'.repeat(n),
  "heredoc with unbalanced template braces": (n) => "x = <<EOT\n" + "${ {\n".repeat(n) + "EOT\n",
  "many dotted words": (n) => "a.".repeat(n),
  "long dotted path": (n) => "x = a" + ".b".repeat(n),
  "long dotted path ending in a call": (n) => "x = a" + ".b".repeat(n) + "(",
  "long dashed path": (n) => "x = a" + ".b-c".repeat(n) + "-(",
  "many quoted keys": (n) => "x = {" + '"k" = '.repeat(n),
  "many quoted keys without a value": (n) => 'x = { "k" "k" ' + '"k \\" '.repeat(n),
  "many indexed references": (n) => "x = " + "a.b[".repeat(n),
  "many short reference lines": (n) => "a = b.c\n".repeat(n),
  "many bare words in a list": (n) => "x = [" + "a ".repeat(n),
  "many bare reference lines": (n) => "a = b\n".repeat(n),
  "many bare list elements": (n) => "x = [" + "a, ".repeat(n),
  "many bare words before labels": (n) => "x = [" + 'a "b" "c" '.repeat(n),
};

const SIZES: Record<string, number> = {
  "deeply nested strings": 20_000,
  "nested braces in a template": 20_000,
  "nested braces in an object": 20_000,
  "nested conditionals": 20_000,
  "unterminated heredoc": 5_000,
  "many heredoc openers": 10_000,
  "unterminated block comment": 20_000,
  "unterminated template lines": 20_000,
  "long identifier": 100_000,
  "many block labels": 5_000,
  "many short lines": 100_000,
  "many escaped quotes": 100_000,
  "many bare block headers": 20_000,
  "conditional for heads": 20_000,
  "unbalanced template braces": 5_000,
  "heredoc with unbalanced template braces": 20_000,
  "many dotted words": 100_000,
  "long dotted path": 100_000,
  "long dotted path ending in a call": 100_000,
  "long dashed path": 100_000,
  "many quoted keys": 20_000,
  "many quoted keys without a value": 20_000,
  "many indexed references": 20_000,
  "many short reference lines": 100_000,
  "many bare words in a list": 100_000,
  "many bare reference lines": 100_000,
  "many bare list elements": 50_000,
};

const sizeOf = (name: string): number => SIZES[name] ?? 50_000;

const ATTEMPTS = 3;
const RUNS_PER_TIMING = 3;

// Returns the best of RUNS_PER_TIMING run times in milliseconds.
function bestTime(run: () => void): number {
  let best = Infinity;
  for (let i = 0; i < RUNS_PER_TIMING; i++) {
    const start = performance.now();
    run();
    best = Math.min(best, performance.now() - start);
  }
  return best;
}

describe("pathological input", () => {
  const hljs = createHljs();
  const highlight = (code: string) => hljs.highlight(code, { language: "terraform" }).value;

  it.each(Object.keys(BUILDERS))("%s gives balanced, escaped output", (name) => {
    const html = highlight(BUILDERS[name](sizeOf(name)));
    expect(html.length).toBeGreaterThan(0);
    const opens = html.match(/<span\b/g)?.length ?? 0;
    const closes = html.match(/<\/span>/g)?.length ?? 0;
    expect(closes).toBe(opens);
    expect(html.replace(/<span class="[^"<>]*">|<\/span>/g, "")).not.toMatch(/[<>]/);
  });

  // Doubling the input must not much more than double the time, so quadratic scanning fails on any machine.
  // A machine pause fails one attempt by chance; quadratic scanning fails every attempt.
  it.each(Object.keys(BUILDERS))(
    "%s scales linearly",
    (name) => {
      const n = Math.ceil(sizeOf(name) / 4);
      const small = BUILDERS[name](n);
      const large = BUILDERS[name](n * 2);
      highlight(small);
      const attempts: string[] = [];
      for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
        const smallTime = bestTime(() => highlight(small));
        const largeTime = bestTime(() => highlight(large));
        if (largeTime < smallTime * 3 + 25) return;
        attempts.push(`small ${smallTime.toFixed(1)}ms, large ${largeTime.toFixed(1)}ms`);
      }
      expect.fail(`every attempt exceeded the bound: ${attempts.join("; ")}`);
    },
    60_000,
  );
});
