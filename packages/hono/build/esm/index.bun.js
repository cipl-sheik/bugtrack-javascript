import { earlyPatchHono } from "@bugtrack/server-utils";
import { Hono } from "hono";
import { bugtrack } from "./bun/middleware.js";
import { init } from "./bun/sdk.js";
export * from "@bugtrack/bun";
// src/index.bun.ts
earlyPatchHono(Hono);
export { bugtrack, init };

//# sourceMappingURL=index.bun.js.map