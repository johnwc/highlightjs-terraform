# Changelog

## 2.0.1

- Each release now has the npm package attached as `highlightjs-terraform-<version>.tgz`. Install that file: its bytes never change, while GitHub's automatic source archives can be compressed differently later and then fail a lockfile's integrity check.

## 2.0.0

### Breaking changes

- Requires highlight.js 11. highlight.js 9 and 10 are no longer supported.
- The package is now an ES module (`"type": "module"`). The package is an ES module only, so use `import`. On a Node version that can `require` ES modules, `require("highlightjs-terraform")` returns an object, so use its `default` property. Older Node versions throw `ERR_REQUIRE_ESM`.
- Requires Node 20 or later.
- The default export is the language function. Register it with `hljs.registerLanguage("terraform", terraform)`. The old `definer` export and the `window.hljsDefineTerraform` browser global are gone.
- The browser build is now `dist/terraform.min.js`, which registers itself on the global `hljs`. An ES module build is in `dist/terraform.es.min.js`.

### Changes

- Grammar rewritten in TypeScript with types from highlight.js.
- Adds `//` and `/* */` comments, any block type including nested blocks, attribute names, exponents in numbers, escape sequences, `%{...}` template directives, heredocs, provider-defined functions, whole reference paths such as `var.x.y`, `each.key` and `acme_thing.example.id` including dynamic block iterators, bare names used as values such as `for` loop variables, quoted object keys, type keywords, and `for`, `in` and `if` in expressions.
- Interpolation now uses the `subst` scope and function calls use `built_in`, instead of `variable` and `meta`.
- Better auto-detection relevance that does not take over other common languages.
- Fixes the package description.
