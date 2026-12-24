Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("./_virtual/_rolldown/runtime.js");
const require_sdk = require("./client/sdk.js");
require("./client/index.js");
exports.init = require_sdk.init;
var _bugtrack_solid = require("@bugtrack/solid");
Object.prototype.hasOwnProperty.call(_bugtrack_solid, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_solid["__proto__"]
});
Object.keys(_bugtrack_solid).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_solid[k];
});
