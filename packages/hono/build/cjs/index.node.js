Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_server_utils = require("@bugtrack/server-utils");
let hono = require("hono");
const require_middleware = require("./node/middleware.js");
const require_sdk = require("./node/sdk.js");
// src/index.node.ts
(0, _bugtrack_server_utils.earlyPatchHono)(hono.Hono);
exports.bugtrack = require_middleware.bugtrack;
exports.init = require_sdk.init;
var _bugtrack_node = require("@bugtrack/node");
Object.prototype.hasOwnProperty.call(_bugtrack_node, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_node["__proto__"]
});
Object.keys(_bugtrack_node).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_node[k];
});

//# sourceMappingURL=index.node.js.map