let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
// src/scope-utils.ts
/**
* Set cloud resource context on scope.
*/
function addCloudResourceContext(scope) {
	scope.setContext("cloud_resource", { [_bugtrack_conventions_attributes.CLOUD_PROVIDER]: "cloudflare" });
}
/**
* Set culture context on scope
*/
function addCultureContext(scope, cf) {
	scope.setContext("culture", { timezone: cf.timezone });
}
exports.addCloudResourceContext = addCloudResourceContext;
exports.addCultureContext = addCultureContext;

//# sourceMappingURL=scope-utils.js.map