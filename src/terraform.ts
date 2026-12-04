/*
Language: Terraform
Description: Terraform and HashiCorp Configuration Language (HCL) syntax.
Author: Nikos Tsirmirakis <nikos.tsirmirakis@winopsdba.com>
Contributors: taga3s (includes improvements adapted from @taga3s/highlightjs-terraform, MIT)
Website: https://developer.hashicorp.com/terraform/language
Category: config
*/

import type { HLJSApi, Language, Mode } from "highlight.js";

export default function terraform(hljs: HLJSApi): Language {
  const regex = hljs.regex;

  // HCL identifiers may contain dashes after the first character.
  const IDENT = /[A-Za-z_][\w-]*/;

  const TYPE_CONSTRUCTORS = ["list", "set", "map", "tuple", "object", "optional"];
  const TYPE_KEYWORDS = ["string", "number", "bool", "any", ...TYPE_CONSTRUCTORS];

  const KEYWORDS = {
    $pattern: IDENT,
    keyword: ["for", "in", "if"],
    literal: ["true|0", "false|0", "null|0"],
    type: TYPE_KEYWORDS.map((t) => `${t}|0`),
  };

  const DIRECTIVE_KEYWORDS = {
    $pattern: IDENT,
    keyword: ["if", "else", "endif", "for", "in", "endfor"],
    literal: ["true|0", "false|0", "null|0"],
  };

  const COMMENTS: Mode[] = [
    hljs.HASH_COMMENT_MODE,
    hljs.C_LINE_COMMENT_MODE,
    hljs.C_BLOCK_COMMENT_MODE,
  ];

  const NUMBER: Mode = {
    scope: "number",
    match: /\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b(?!\.)/,
    relevance: 0,
  };

  // Consumes malformed forms such as `1.2.3`, `.5` and `5.` so no part of them is coloured as a number.
  const NOT_A_NUMBER: Mode = {
    match: /\.?\d+(?:\.\d*)+|\.\d+/,
    relevance: 0,
  };

  // One step of a reference path: `.name`, legacy `.0` or legacy `.*`; a name followed by `(` is a call, not a step.
  // The length bound keeps scanning linear on long dashed words.
  const NAME_STEP = /\.(?:[A-Za-z_][\w-]{0,127}(?![\w(-])|\*)/;
  const STEP = regex.either(NAME_STEP, /\.\d+(?![\w-])/);

  // Words a bare reference never takes, so they keep their keyword, literal or type colour.
  const NOT_REFERENCE = ["for", "in", "if", "else", "endif", "endfor", "true", "false", "null", ...TYPE_KEYWORDS];

  // Labels are quoted strings or bare identifiers; bare labels stay unscoped.
  const LABELS_THEN_BRACE = /(?:[ \t]+(?:"[^"\n]*"|[A-Za-z_][\w-]{0,127})){0,3}[ \t]*\{/;

  // A bare word before `=` or before labels and `{` names an attribute or block, never a value.
  const NOT_A_VALUE = regex.either(/[ \t]*=(?![=>])/, LABELS_THEN_BRACE);

  // A dotted reference path or a bare name; index and splat brackets end the span and a following `.name` starts a new one.
  const REFERENCE: Mode = {
    scope: "variable",
    end: `(?!${STEP})`,
    contains: [{ match: STEP, relevance: 0 }],
    variants: [
      {
        begin: regex.either(
          regex.concat(/\b(?:var|local)/, regex.lookahead(NAME_STEP)),
          /\beach(?=\.(?:key|value)\b)/,
          /\bcount(?=\.index\b)/,
          /\bpath(?=\.(?:module|root|cwd)\b)/,
          /\bterraform(?=\.(?:workspace|applying)\b)/,
        ),
        relevance: 2,
      },
      {
        begin: regex.either(regex.concat(/\b[A-Za-z_][\w-]{0,127}/, regex.lookahead(STEP)), NAME_STEP),
        relevance: 0,
      },
      {
        begin: regex.concat(/\b/, `(?!(?:${NOT_REFERENCE.join("|")})(?![\\w-]))`, /[A-Za-z_][\w-]{0,127}(?![\w(-]|::)/, `(?!${NOT_A_VALUE})`),
        relevance: 0,
      },
    ],
  };

  const PROVIDER_FUNCTION: Mode = {
    scope: "built_in",
    match: regex.concat(/\bprovider::/, IDENT, /::/, IDENT, regex.lookahead(/\(/)),
    relevance: 2,
  };

  const FUNCTION_CALL: Mode = {
    scope: "built_in",
    match: regex.concat(
      /\b/,
      `(?!(?:${TYPE_CONSTRUCTORS.join("|")})\\()`,
      /[A-Za-z_]\w*/,
      regex.lookahead(/\(/),
    ),
    relevance: 0,
  };

  // The length bound keeps scanning linear on long dashed words with no `=`.
  const ATTRIBUTE: Mode = {
    scope: "attr",
    match: regex.concat(/\b[A-Za-z_][\w-]{0,127}/, regex.lookahead(/[ \t]*=(?![=>])/)),
    relevance: 0,
  };

  // Object keys written as `key: value`, only used inside object literals.
  const OBJECT_KEY: Mode = {
    scope: "attr",
    match: regex.concat(/\b[A-Za-z_][\w-]{0,127}/, regex.lookahead(/[ \t]*:(?!:)/)),
    relevance: 0,
  };

  const STRING_ESCAPE: Mode = {
    scope: "char.escape",
    match: /\\(?:u[0-9A-Fa-f]{4}|U[0-9A-Fa-f]{8}|[\s\S])/,
    relevance: 0,
  };

  const TEMPLATE_ESCAPE: Mode = {
    scope: "char.escape",
    match: /\$\$\{|%%\{/,
    relevance: 0,
  };

  // Templates and braces nest by building one set of modes per level, up to MAX_DEPTH.
  // Deeper text stays plain, which keeps the highlighter's output tree shallow.
  const MAX_DEPTH = 4;

  interface Level {
    values: Mode[];
    braces: Mode;
    key: Mode;
  }

  // The rest of a quoted object key after its opening quote, up to the `=` or `:` that follows it.
  const QUOTED_KEY_REST = /(?:[^"\\\n]|\\.)*"[ \t]*(?:=(?![=>])|:(?!:))/;

  // A line that starts an attribute or a block, which cannot occur directly inside `${ }` or `%{ }`.
  const ITEM_LINE = regex.lookahead(
    /^[ \t]*[A-Za-z_][\w-]{0,127}[ \t]*(?:=(?![=>])|(?:"[^"\n]*"[ \t]*){0,3}\{)/,
  );

  // A block header with a quoted label, which cannot occur inside any expression.
  const HEADER_LINE = /^[ \t]*[A-Za-z_][\w-]{0,127}(?:[ \t]+"[^"\n]*"){1,3}[ \t]*\{/;

  const buildLevel = (inner: Level | null): Level => {
    // A template in a quoted string ends at the next attribute or block line; one in a heredoc ends at a quoted-label block header.
    const templates = (inString: boolean): Mode[] => {
      if (!inner) return [];
      const end = (close: RegExp) => regex.either(close, inString ? ITEM_LINE : regex.lookahead(HEADER_LINE));
      return [
        {
          scope: "subst",
          begin: /\$\{~?/,
          end: end(/~?\}/),
          keywords: KEYWORDS,
          contains: [inner.braces, ...inner.values],
          relevance: 0,
        },
        {
          scope: "subst",
          begin: /%\{~?/,
          end: end(/~?\}/),
          keywords: DIRECTIVE_KEYWORDS,
          contains: [inner.braces, ...inner.values],
          relevance: 0,
        },
      ];
    };

    const string: Mode = {
      scope: "string",
      begin: /"/,
      end: regex.either(/"/, /$/, ITEM_LINE),
      contains: [STRING_ESCAPE, TEMPLATE_ESCAPE, ...templates(true)],
      relevance: 0,
    };

    const key: Mode = {
      scope: "attr",
      begin: regex.concat(/"/, regex.lookahead(QUOTED_KEY_REST)),
      end: regex.either(/"/, /$/, ITEM_LINE),
      contains: [STRING_ESCAPE, TEMPLATE_ESCAPE, ...templates(true)],
      relevance: 0,
    };

    const heredoc: Mode = hljs.END_SAME_AS_BEGIN({
      scope: "string",
      begin: regex.concat(/<<-?/, `(${IDENT.source})`, regex.lookahead(/[ \t]*\r?$/)),
      end: regex.concat(/^[ \t]*/, `(${IDENT.source})`, regex.lookahead(/[ \t]*\r?$/)),
      contains: [TEMPLATE_ESCAPE, ...templates(false)],
      relevance: 0,
    });

    const values: Mode[] = [heredoc, string, NUMBER, NOT_A_NUMBER, REFERENCE, PROVIDER_FUNCTION, FUNCTION_CALL];

    // Object literals inside templates, so their closing brace does not end the template.
    // At the deepest level the braces nest in themselves, which pairs every brace without adding spans.
    const braces: Mode = {
      begin: /\{/,
      end: regex.either(/\}/, regex.lookahead(HEADER_LINE)),
      keywords: KEYWORDS,
      contains: [],
      relevance: 0,
    };
    braces.contains = [...COMMENTS, ATTRIBUTE, inner ? inner.braces : braces, key, ...values];

    return { values, braces, key };
  };

  // An attribute or block line in column 0, or a quoted-label block header, which ends an unclosed bracket, branch or `for` head.
  const STATEMENT_LINE = regex.lookahead(
    regex.either(/^[A-Za-z_][\w-]{0,127}[ \t]*(?:=(?![=>])|(?:"[^"\n]*"[ \t]*){0,3}\{)/, HEADER_LINE),
  );

  let level: Level = buildLevel(null);
  for (let depth = 0; depth < MAX_DEPTH; depth++) level = buildLevel(level);
  const EXPRESSION = level.values;

  // Object literals, so `key:` is coloured only where an object key can occur.
  const OBJECT: Mode = {
    begin: /\{/,
    end: /\}/,
    keywords: KEYWORDS,
    contains: [],
    relevance: 0,
  };

  // The head of a `for` expression up to its colon, so the collection before the colon is not a key.
  const FOR_HEAD: Mode = {
    begin: /\bfor(?![\w-])/,
    beginScope: "keyword",
    end: regex.either(/:/, STATEMENT_LINE),
    keywords: KEYWORDS,
    contains: [],
    relevance: 0,
  };

  // The true branch of a conditional up to its colon, so a value before the colon is not a key.
  const CONDITIONAL: Mode = {
    begin: /\?/,
    end: regex.either(/:/, regex.lookahead(/[}\])]/), STATEMENT_LINE),
    keywords: KEYWORDS,
    contains: [],
    relevance: 0,
  };

  // Brackets, so their closing bracket does not end a conditional branch and no block header is found inside them.
  const GROUP: Mode = {
    begin: /[(\[]/,
    end: regex.either(/[)\]]/, STATEMENT_LINE),
    keywords: KEYWORDS,
    contains: [],
    relevance: 0,
  };

  const BRANCH_CONTENTS: Mode[] = [...COMMENTS, OBJECT, GROUP, FOR_HEAD, CONDITIONAL, ...EXPRESSION];
  FOR_HEAD.contains = [...COMMENTS, OBJECT, GROUP, CONDITIONAL, ...EXPRESSION];
  CONDITIONAL.contains = BRANCH_CONTENTS;
  GROUP.contains = BRANCH_CONTENTS;
  OBJECT.contains = [...COMMENTS, OBJECT, FOR_HEAD, CONDITIONAL, OBJECT_KEY, ATTRIBUTE, level.key, ...EXPRESSION];

  const BLOCK_LABEL: Mode = {
    scope: "string",
    match: /"[^"\n]*"/,
    relevance: 0,
  };

  const LABELED_BLOCK: Mode = {
    begin: [
      /^[ \t]*/,
      regex.concat(
        regex.either("resource", "data", "ephemeral", "variable", "output", "module", "provider", "check"),
        regex.lookahead(/(?:[ \t]+"[^"\n]*"){1,3}[ \t]*\{/),
      ),
    ],
    beginScope: { 2: "keyword" },
    end: /\{/,
    contains: [BLOCK_LABEL],
    relevance: 10,
  };

  const UNIQUE_BLOCK: Mode = {
    begin: [
      /^[ \t]*/,
      regex.concat(regex.either("terraform", "locals"), regex.lookahead(/[ \t]*\{/)),
    ],
    beginScope: { 2: "keyword" },
    end: /\{/,
    relevance: 10,
  };

  // Any other block header, such as `lifecycle`, `dynamic "x"`, `backend "s3"` or `resource acme_thing example`.
  const BLOCK: Mode = {
    begin: [
      /^[ \t]*/,
      regex.concat(/(?!(?:for|if|in)(?![\w-]))/, IDENT, regex.lookahead(LABELS_THEN_BRACE)),
    ],
    beginScope: { 2: "keyword" },
    end: /\{/,
    contains: [BLOCK_LABEL],
    relevance: 0,
  };

  return {
    name: "Terraform",
    aliases: ["tf", "hcl"],
    keywords: KEYWORDS,
    // Semicolons and closing HTML tags never appear in HCL outside strings and comments.
    illegal: /;|<\//,
    contains: [
      ...COMMENTS,
      LABELED_BLOCK,
      UNIQUE_BLOCK,
      BLOCK,
      OBJECT,
      GROUP,
      CONDITIONAL,
      ATTRIBUTE,
      ...EXPRESSION,
    ],
  };
}
