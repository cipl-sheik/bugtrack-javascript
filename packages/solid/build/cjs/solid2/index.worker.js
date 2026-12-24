Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_errors = require("./client/errors.js");
const require_sdk = require("./client/sdk.js");
require("./client/index.js");
const require_errors$1 = require("./server/errors.js");
const require_tracePropagation = require("./server/tracePropagation.js");
const require_observe = require("./server/observe.js");
exports.getDefaultIntegrations = require_sdk.getDefaultIntegrations;
exports.init = require_sdk.init;
exports.solidErrorsIntegration = require_errors.solidErrorsIntegration;
exports.solidServerErrorsIntegration = require_errors$1.solidServerErrorsIntegration;
exports.solidServerObserveIntegration = require_observe.solidServerObserveIntegration;
exports.solidServerTracePropagationIntegration = require_tracePropagation.solidServerTracePropagationIntegration;
var _bugtrack_browser = require("@bugtrack/browser");
Object.prototype.hasOwnProperty.call(_bugtrack_browser, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_browser["__proto__"]
});
Object.keys(_bugtrack_browser).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_browser[k];
});
