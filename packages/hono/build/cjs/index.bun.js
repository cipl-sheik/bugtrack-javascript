Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_server_utils = require("@bugtrack/server-utils");
let hono = require("hono");
const require_middleware = require("./bun/middleware.js");
const require_sdk = require("./bun/sdk.js");
// src/index.bun.ts
(0, _bugtrack_server_utils.earlyPatchHono)(hono.Hono);
exports.bugtrack = require_middleware.bugtrack;
exports.init = require_sdk.init;
var _bugtrack_bun = require("@bugtrack/bun");
Object.prototype.hasOwnProperty.call(_bugtrack_bun, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_bun["__proto__"]
});
Object.keys(_bugtrack_bun).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_bun[k];
});

//# sourceMappingURL=index.bun.js.map