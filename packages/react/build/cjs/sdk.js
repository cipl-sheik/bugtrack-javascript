let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
let react = require("react");
const require_isSyntheticEvent = require("./isSyntheticEvent.js");
// src/sdk.ts
/**
* Inits the React SDK
*/
function init(options) {
	const opts = { ...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options) };
	(0, _bugtrack_core.applySdkMetadata)(opts, "react");
	opts._metadata = {
		...opts._metadata,
		frameworks: {
			...opts._metadata?.frameworks,
			react: react.version
		}
	};
	(0, _bugtrack_browser.setContext)("react", { version: react.version });
	const client = (0, _bugtrack_browser.init)(opts);
	(0, _bugtrack_core.setNormalizeStringifier)(normalizeStringifyValue);
	return client;
}
function normalizeStringifyValue(value) {
	if (require_isSyntheticEvent.isSyntheticEvent(value)) return "[SyntheticEvent]";
	return (0, _bugtrack_browser.normalizeStringifyValue)(value);
}
exports.init = init;

//# sourceMappingURL=sdk.js.map