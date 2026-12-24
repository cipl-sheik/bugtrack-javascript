Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_sdk = require("./sdk.js");
const require_performance = require("./performance.js");
const require_config = require("./config.js");
exports.init = require_sdk.init;
exports.trackComponent = require_performance.trackComponent;
exports.withBugTrackConfig = require_config.withBugTrackConfig;
var _bugtrack_browser = require("@bugtrack/browser");
Object.prototype.hasOwnProperty.call(_bugtrack_browser, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_browser["__proto__"]
});
Object.keys(_bugtrack_browser).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_browser[k];
});
