import { earlyPatchHono } from "@bugtrack/server-utils/no-diagnostic-channels";
import { Hono } from "hono";
export { bugtrack } from "./cloudflare/middleware.js";
export * from "@bugtrack/cloudflare";
// src/index.cloudflare.ts
earlyPatchHono(Hono);

//# sourceMappingURL=index.cloudflare.js.map