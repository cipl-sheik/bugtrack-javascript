import { CLOUD_PROVIDER } from "@bugtrack/conventions/attributes";
// src/scope-utils.ts
/**
* Set cloud resource context on scope.
*/
function addCloudResourceContext(scope) {
	scope.setContext("cloud_resource", { [CLOUD_PROVIDER]: "cloudflare" });
}
/**
* Set culture context on scope
*/
function addCultureContext(scope, cf) {
	scope.setContext("culture", { timezone: cf.timezone });
}
export { addCloudResourceContext, addCultureContext };

//# sourceMappingURL=scope-utils.js.map