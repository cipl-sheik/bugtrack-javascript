Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_server_utils_no_diagnostic_channels = require("@bugtrack/server-utils/no-diagnostic-channels");
let hono = require("hono");
const require_middleware = require("./deno/middleware.js");
const require_sdk = require("./deno/sdk.js");
// src/index.deno.ts
(0, _bugtrack_server_utils_no_diagnostic_channels.earlyPatchHono)(hono.Hono);
exports.bugtrack = require_middleware.bugtrack;
exports.init = require_sdk.init;
var _bugtrack_deno = require("@bugtrack/deno");
Object.prototype.hasOwnProperty.call(_bugtrack_deno, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_deno["__proto__"]
});
Object.keys(_bugtrack_deno).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_deno[k];
});

//# sourceMappingURL=index.deno.js.map