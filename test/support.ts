import hljsCore from "highlight.js/lib/core";
import type { HLJSApi } from "highlight.js";
import terraform from "../src/terraform";

// Returns a fresh highlight.js instance in debug mode with only terraform registered.
export function createHljs(): HLJSApi {
  const hljs = hljsCore.newInstance();
  hljs.debugMode();
  hljs.registerLanguage("terraform", terraform);
  return hljs;
}
