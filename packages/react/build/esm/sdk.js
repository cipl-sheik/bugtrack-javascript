import { init as init$1, normalizeStringifyValue as normalizeStringifyValue$1, setContext } from "@bugtrack/browser";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, setNormalizeStringifier } from "@bugtrack/core";
import { version } from "react";
import { isSyntheticEvent } from "./isSyntheticEvent.js";
// src/sdk.ts
/**
* Inits the React SDK
*/
function init(options) {
	const opts = { ..._INTERNAL_captureOptionsSetByUser(options) };
	applySdkMetadata(opts, "react");
	opts._metadata = {
		...opts._metadata,
		frameworks: {
			...opts._metadata?.frameworks,
			react: version
		}
	};
	setContext("react", { version });
	const client = init$1(opts);
	setNormalizeStringifier(normalizeStringifyValue);
	return client;
}
function normalizeStringifyValue(value) {
	if (isSyntheticEvent(value)) return "[SyntheticEvent]";
	return normalizeStringifyValue$1(value);
}
export { init };

//# sourceMappingURL=sdk.js.map