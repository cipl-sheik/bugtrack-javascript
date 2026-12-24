import { earlyPatchHono } from "@bugtrack/server-utils";
import { Hono } from "hono";
import { bugtrack } from "./node/middleware.js";
import { init } from "./node/sdk.js";
export * from "@bugtrack/node";
// src/index.node.ts
earlyPatchHono(Hono);
export { bugtrack, init };

//# sourceMappingURL=index.node.js.map