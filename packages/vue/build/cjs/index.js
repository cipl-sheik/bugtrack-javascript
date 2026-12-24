Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_sdk = require("./sdk.js");
const require_browserTracingIntegration = require("./browserTracingIntegration.js");
const require_errorhandler = require("./errorhandler.js");
const require_tracing = require("./tracing.js");
const require_integration = require("./integration.js");
const require_routeProvider = require("./routeProvider.js");
const require_pinia = require("./pinia.js");
exports._INTERNAL_createVueRouteProvider = require_routeProvider.createVueRouteProvider;
exports.attachErrorHandler = require_errorhandler.attachErrorHandler;
exports.browserTracingIntegration = require_browserTracingIntegration.browserTracingIntegration;
exports.createBugTrackPiniaPlugin = require_pinia.createBugTrackPiniaPlugin;
exports.createTracingMixins = require_tracing.createTracingMixins;
exports.init = require_sdk.init;
exports.vueIntegration = require_integration.vueIntegration;
var _bugtrack_browser = require("@bugtrack/browser");
Object.prototype.hasOwnProperty.call(_bugtrack_browser, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_browser["__proto__"]
});
Object.keys(_bugtrack_browser).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_browser[k];
});
