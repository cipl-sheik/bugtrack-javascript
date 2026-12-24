Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_errors = require("./server/errors.js");
const require_observe = require("./server/observe.js");
const require_tracePropagation = require("./server/tracePropagation.js");
const require_sdk = require("./server/sdk.js");
require("./server/index.js");
exports.getDefaultIntegrations = require_sdk.getDefaultIntegrations;
exports.init = require_sdk.init;
exports.solidServerErrorsIntegration = require_errors.solidServerErrorsIntegration;
exports.solidServerObserveIntegration = require_observe.solidServerObserveIntegration;
exports.solidServerTracePropagationIntegration = require_tracePropagation.solidServerTracePropagationIntegration;
var _bugtrack_node = require("@bugtrack/node");
Object.prototype.hasOwnProperty.call(_bugtrack_node, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_node["__proto__"]
});
Object.keys(_bugtrack_node).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_node[k];
});
