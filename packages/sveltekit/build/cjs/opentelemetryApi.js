var _opentelemetry_api = require("@opentelemetry/api");
Object.prototype.hasOwnProperty.call(_opentelemetry_api, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _opentelemetry_api["__proto__"]
});
Object.keys(_opentelemetry_api).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _opentelemetry_api[k];
});
