Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_nest = require("./integrations/nest.js");
const require_sdk = require("./sdk.js");
const require_decorators = require("./decorators.js");
exports.BugTrackCron = require_decorators.BugTrackCron;
exports.BugTrackExceptionCaptured = require_decorators.BugTrackExceptionCaptured;
exports.BugTrackTraced = require_decorators.BugTrackTraced;
exports.getDefaultIntegrations = require_sdk.getDefaultIntegrations;
exports.init = require_sdk.init;
exports.nestIntegration = require_nest.nestIntegration;
var _bugtrack_node = require("@bugtrack/node");
Object.prototype.hasOwnProperty.call(_bugtrack_node, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_node["__proto__"]
});
Object.keys(_bugtrack_node).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_node[k];
});
