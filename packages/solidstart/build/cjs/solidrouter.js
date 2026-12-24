Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("./_virtual/_rolldown/runtime.js");
require("./client/solidrouter.js");
const require_solidrouter$1 = require("./server/solidrouter.js");
exports.withBugTrackRouterRouting = require_solidrouter$1.withBugTrackRouterRouting;
var _bugtrack_solid_solidrouter = require("@bugtrack/solid/solidrouter");
Object.prototype.hasOwnProperty.call(_bugtrack_solid_solidrouter, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_solid_solidrouter["__proto__"]
});
Object.keys(_bugtrack_solid_solidrouter).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_solid_solidrouter[k];
});
