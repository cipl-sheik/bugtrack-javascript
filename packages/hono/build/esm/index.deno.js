import { earlyPatchHono } from "@bugtrack/server-utils/no-diagnostic-channels";
import { Hono } from "hono";
import { bugtrack } from "./deno/middleware.js";
import { init } from "./deno/sdk.js";
export * from "@bugtrack/deno";
// src/index.deno.ts
earlyPatchHono(Hono);
export { bugtrack, init };

//# sourceMappingURL=index.deno.js.map