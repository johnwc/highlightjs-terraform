# highlightjs-terraform

Terraform and HCL syntax highlighting for [highlight.js](https://highlightjs.org/) 11.

This is a third-party language package. It is not bundled with highlight.js, so you add it yourself.

## What it highlights

- Comments: `#`, `//` and `/* */`.
- Block types at the start of a line, such as `resource`, `data`, `variable`, `output`, `locals`, `module`, `provider`, `terraform`, `moved`, `import`, `check`, `removed`, and nested blocks such as `lifecycle`, `dynamic "x"`, `content` and `backend "s3"`. Block labels are shown as strings.
- Attribute names before `=`, and object keys before `=` or `:`, including quoted keys such as `"key" = 1`.
- `true`, `false` and `null`.
- Numbers, including decimals and exponents.
- Strings with escape sequences, `${...}` interpolation and `%{...}` template directives (`if`, `else`, `endif`, `for`, `endfor`), including strings nested inside interpolation.
- Heredocs (`<<EOF` and `<<-EOF` with any identifier), with interpolation inside.
- Function calls, including provider-defined functions such as `provider::acme::parse(...)`.
- References as whole dotted paths: `var.x.y`, `local.x`, `module.x.y`, `data.x.y.z`, `each.value.x`, `count.index`, `self.x`, `path.module`, `terraform.workspace`, resource references such as `acme_thing.example.id`, and dynamic block iterators such as `rule.value.port`. Bare names used as values are references too, such as `for` loop variables, `iterator = item`, `ignore_changes = [tags]` and `${name}` in templates. Index and splat brackets such as `[0]` and `[*]` keep their own colours, and the path after them, such as `.id`, is coloured again.
- Type keywords in type constraints: `string`, `number`, `bool`, `any`, `list`, `set`, `map`, `object`, `tuple`, `optional`.
- The `for`, `in` and `if` keywords in expressions.

## Install

This package is not on the npm registry. Install the package file attached to a release:

```bash
npm install highlight.js https://github.com/johnwc/highlightjs-terraform/releases/download/v2.0.1/highlightjs-terraform-2.0.1.tgz
```

It needs Node 20 or later.

## Usage in Node.js and bundlers

```js
import hljs from "highlight.js/lib/core";
import terraform from "highlightjs-terraform";

hljs.registerLanguage("terraform", terraform);

const html = hljs.highlight('resource "acme_thing" "example" {}', { language: "terraform" }).value;
```

The package is an ES module only, so use `import`. On a Node version that can `require` ES modules, `require("highlightjs-terraform")` returns an object, so use its `default` property. Older Node versions throw `ERR_REQUIRE_ESM`. TypeScript types are included.

## Usage in the browser

Load highlight.js first, then `dist/terraform.min.js`. The file registers the language on the global `hljs`.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11/build/styles/default.min.css">
<script src="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11/build/highlight.min.js"></script>
<script src="https://cdn.jsdelivr.net/gh/johnwc/highlightjs-terraform@v2.0.1/dist/terraform.min.js"></script>
<script>hljs.highlightAll();</script>
```

```html
<pre><code class="language-terraform">variable "name" {
  type = string
}</code></pre>
```

As an ES module:

```html
<script type="module">
  import hljs from "https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11/build/es/highlight.min.js";
  import terraform from "https://cdn.jsdelivr.net/gh/johnwc/highlightjs-terraform@v2.0.1/dist/terraform.es.min.js";

  hljs.registerLanguage("terraform", terraform);
  hljs.highlightAll();
</script>
```

## Aliases

The language is registered as `terraform`. The aliases `tf` and `hcl` also work, so `class="language-tf"` and `class="language-hcl"` are highlighted too.

## Development

```bash
npm ci
npm run build
npm test
```

- `src/terraform.ts` is the grammar source. Edit only this file.
- `npm run build` compiles it and writes `src/languages/terraform.js` and `src/languages/terraform.d.ts`. These generated files are committed.
- `npm run check:generated` fails when the committed generated files do not match the source.
- `npm test` runs the markup, auto-detection, alias, performance and packaging tests.
- `npm run test:update` rewrites the expected output in `test/markup/terraform/*.expect.txt`. Read every changed file before you commit it.
- `npm run build:cdn` clones a pinned highlight.js release into a temp folder, runs its CDN build for this grammar and writes `dist/terraform.min.js` and `dist/terraform.es.min.js`. Commit the result.

## Releases

1. Set the new version in `package.json`, add a `CHANGELOG.md` entry, run `npm install` to update the lockfile, run `npm run build` and `npm run build:cdn`, and commit.
2. Merge the commit to `master`.
3. Start the release in one of two ways:
    - Run the Release workflow on `master` from the Actions tab ("Run workflow"). It creates the tag `v` plus the version from `package.json`, for example `v2.0.1`.
    - Or push that tag yourself on the merged commit.

The "Run workflow" button appears only once the workflow file is on `master`. The release workflow fails when a manual run is not started from the `master` branch, when the commit is not on `master`, when a pushed tag does not match `package.json`, and when a manual run finds the tag already exists. It checks the generated files, tests, checks that the committed `dist` files match a fresh CDN build, and creates a GitHub Release with the npm package and the generated files attached. A version with a hyphen, such as `2.1.0-rc.1`, is marked as a pre-release. It does not publish to npm. Only one release runs at a time and GitHub keeps only one waiting, so if a waiting release run is cancelled, run it again.

## Credits

Original grammar by Nikos Tsirmirakis. Includes improvements adapted from [@taga3s/highlightjs-terraform](https://www.npmjs.com/package/@taga3s/highlightjs-terraform), MIT.

## License

[MIT](LICENSE)
