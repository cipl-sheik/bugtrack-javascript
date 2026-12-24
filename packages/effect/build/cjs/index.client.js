Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_index = require("./client/index.js");
const require_tracer = require("./client/tracer.js");
const require_tracer$1 = require("./tracer.js");
const require_sdk = require("./client/sdk.js");
const require_logger = require("./logger.js");
const require_metrics = require("./metrics.js");
exports.init = require_sdk.init;
exports.layer = require_index.layer;
exports.layerExternalSpan = require_tracer$1.layerExternalSpan;
exports.layerLogger = require_logger.layerLogger;
exports.layerMetrics = require_metrics.layerMetrics;
exports.layerTracer = require_tracer.layerTracer;
var _bugtrack_browser = require("@bugtrack/browser");
Object.prototype.hasOwnProperty.call(_bugtrack_browser, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_browser["__proto__"]
});
Object.keys(_bugtrack_browser).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_browser[k];
});
