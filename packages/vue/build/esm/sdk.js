import { getDefaultIntegrations, init as init$1 } from "@bugtrack/browser";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, setNormalizeStringifier } from "@bugtrack/core";
import { vueIntegration } from "./integration.js";
import { normalizeStringifyValue as normalizeStringifyValue$1 } from "./normalizeStringifyValue.js";
// src/sdk.ts
/**
* Inits the Vue SDK
*/
function init(options = {}) {
	const opts = {
		defaultIntegrations: [...getDefaultIntegrations(options), vueIntegration()],
		..._INTERNAL_captureOptionsSetByUser(options)
	};
	applySdkMetadata(opts, "vue");
	const client = init$1(opts);
	setNormalizeStringifier(normalizeStringifyValue$1);
	return client;
}
export { init };

//# sourceMappingURL=sdk.js.map