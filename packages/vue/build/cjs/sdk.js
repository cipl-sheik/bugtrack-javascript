let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
const require_integration = require("./integration.js");
const require_normalizeStringifyValue = require("./normalizeStringifyValue.js");
// src/sdk.ts
/**
* Inits the Vue SDK
*/
function init(options = {}) {
	const opts = {
		defaultIntegrations: [...(0, _bugtrack_browser.getDefaultIntegrations)(options), require_integration.vueIntegration()],
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options)
	};
	(0, _bugtrack_core.applySdkMetadata)(opts, "vue");
	const client = (0, _bugtrack_browser.init)(opts);
	(0, _bugtrack_core.setNormalizeStringifier)(require_normalizeStringifyValue.normalizeStringifyValue);
	return client;
}
exports.init = init;

//# sourceMappingURL=sdk.js.map