Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("./_virtual/_rolldown/runtime.js");
const require_sdk = require("./client/sdk.js");
const require_piniaIntegration = require("./client/piniaIntegration.js");
const require_vueIntegration = require("./client/vueIntegration.js");
require("./client/index.js");
exports.init = require_sdk.init;
exports.piniaIntegration = require_piniaIntegration.piniaIntegration;
exports.vueIntegration = require_vueIntegration.vueIntegration;
var _bugtrack_vue = require("@bugtrack/vue");
Object.prototype.hasOwnProperty.call(_bugtrack_vue, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_vue["__proto__"]
});
Object.keys(_bugtrack_vue).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_vue[k];
});
