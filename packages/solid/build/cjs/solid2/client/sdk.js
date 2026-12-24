let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
const require_errors = require("./errors.js");
// src/solid2/client/sdk.ts
/**
* Initializes the Solid SDK for Solid 2.
*/
function init(options) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		...options
	};
	(0, _bugtrack_core.applySdkMetadata)(opts, "solid");
	return (0, _bugtrack_browser.init)(opts);
}
function getDefaultIntegrations(options) {
	return [...(0, _bugtrack_browser.getDefaultIntegrations)(options), require_errors.solidErrorsIntegration()];
}
exports.getDefaultIntegrations = getDefaultIntegrations;
exports.init = init;

//# sourceMappingURL=sdk.js.map