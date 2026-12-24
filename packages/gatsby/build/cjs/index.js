Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_sdk = require("./sdk.js");
exports.init = require_sdk.init;
var _bugtrack_react = require("@bugtrack/react");
Object.prototype.hasOwnProperty.call(_bugtrack_react, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_react["__proto__"]
});
Object.keys(_bugtrack_react).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_react[k];
});
