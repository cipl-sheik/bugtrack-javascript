Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("../_virtual/_rolldown/runtime.js");
const require_sdk = require("./sdk.js");
const require_handleError = require("./handleError.js");
const require_load = require("./load.js");
const require_browserTracingIntegration = require("./browserTracingIntegration.js");
exports.browserTracingIntegration = require_browserTracingIntegration.browserTracingIntegration;
exports.handleErrorWithBugTrack = require_handleError.handleErrorWithBugTrack;
exports.init = require_sdk.init;
exports.wrapLoadWithBugTrack = require_load.wrapLoadWithBugTrack;
var _bugtrack_svelte = require("@bugtrack/svelte");
Object.prototype.hasOwnProperty.call(_bugtrack_svelte, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_svelte["__proto__"]
});
Object.keys(_bugtrack_svelte).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_svelte[k];
});
