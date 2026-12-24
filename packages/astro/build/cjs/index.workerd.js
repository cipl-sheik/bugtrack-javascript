Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_runtime = require("./_virtual/_rolldown/runtime.js");
const require_middleware = require("./server/middleware.js");
let cloudflare_workers = require("cloudflare:workers");
const require_sdk = require("./worker/sdk.js");
require("./index.worker.js");
cloudflare_workers = require_runtime.__toESM(cloudflare_workers, 1);
// src/index.workerd.ts
require_sdk.setBindingsGetter(() => cloudflare_workers.env);
exports.handleRequest = require_middleware.handleRequest;
exports.init = require_sdk.init;
var _bugtrack_cloudflare = require("@bugtrack/cloudflare");
Object.prototype.hasOwnProperty.call(_bugtrack_cloudflare, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_cloudflare["__proto__"]
});
Object.keys(_bugtrack_cloudflare).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_cloudflare[k];
});

//# sourceMappingURL=index.workerd.js.map