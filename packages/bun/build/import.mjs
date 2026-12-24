import { registerBunRuntimeInjection } from "@bugtrack/server-runtime-injection/bun";
// src/import.mjs
/**
* Orchestrion runtime hook for Bun 1.5 and later.
*
* `init()` registers the same hook, but it only applies to modules imported
* after `init()`. Load this via the `--preload` argument to `bun run`, or the
* `preload` option in `bunfig.toml`, to also instrument modules imported
* before it, such as static imports in the entry module.
*
* For example:
*
* ```bash
* $ bun --preload @bugtrack/bun/import app.ts
* ```
*
* @module
*/
registerBunRuntimeInjection();
