Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_browserTracingIntegration = require("./client/browserTracingIntegration.js");
const require_sdk = require("./client/sdk.js");
exports.browserTracingIntegration = require_browserTracingIntegration.browserTracingIntegration;
exports.init = require_sdk.init;
var _bugtrack_browser = require("@bugtrack/browser");
Object.prototype.hasOwnProperty.call(_bugtrack_browser, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_browser["__proto__"]
});
Object.keys(_bugtrack_browser).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_browser[k];
});
