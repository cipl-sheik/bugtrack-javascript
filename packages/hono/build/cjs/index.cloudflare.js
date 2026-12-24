Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_server_utils_no_diagnostic_channels = require("@bugtrack/server-utils/no-diagnostic-channels");
let hono = require("hono");
const require_middleware = require("./cloudflare/middleware.js");
// src/index.cloudflare.ts
(0, _bugtrack_server_utils_no_diagnostic_channels.earlyPatchHono)(hono.Hono);
exports.bugtrack = require_middleware.bugtrack;
var _bugtrack_cloudflare = require("@bugtrack/cloudflare");
Object.prototype.hasOwnProperty.call(_bugtrack_cloudflare, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_cloudflare["__proto__"]
});
Object.keys(_bugtrack_cloudflare).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_cloudflare[k];
});

//# sourceMappingURL=index.cloudflare.js.map