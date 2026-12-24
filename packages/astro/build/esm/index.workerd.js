import { handleRequest } from "./server/middleware.js";
import * as cloudflareWorkers from "cloudflare:workers";
import { init, setBindingsGetter } from "./worker/sdk.js";
import "./index.worker.js";
export * from "@bugtrack/cloudflare";
// src/index.workerd.ts
setBindingsGetter(() => cloudflareWorkers.env);
export { handleRequest, init };

//# sourceMappingURL=index.workerd.js.map