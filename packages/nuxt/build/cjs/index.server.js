Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("./_virtual/_rolldown/runtime.js");
const require_sdk = require("./server/sdk.js");
require("./server/index.js");
exports.init = require_sdk.init;
var _bugtrack_node = require("@bugtrack/node");
Object.prototype.hasOwnProperty.call(_bugtrack_node, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_node["__proto__"]
});
Object.keys(_bugtrack_node).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_node[k];
});
