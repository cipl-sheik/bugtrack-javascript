import { SDK_VERSION, debug, getClient, getGlobalSingleton, getReportDialogEndpoint } from "@bugtrack/core";
import { DEBUG_BUILD } from "./debug-build.js";
import { WINDOW } from "./types.js";
// src/trustedTypes.ts
const POLICY_NAME = "bugtrack-sdk";
/** The base URL that `lazyLoadIntegration` loads bundles from. */
function getCdnBaseUrl() {
	return (getClient()?.getOptions())?.cdnBaseUrl || "https://browser.bugtrack-cdn.com";
}
function isReportDialogURL(input) {
	const dsn = getClient()?.getDsn();
	return !!dsn && input.startsWith(`${getReportDialogEndpoint(dsn, {}).split("?")[0]}?`);
}
function isCdnBundleURL(input) {
	const prefix = new URL(`/${SDK_VERSION}/`, getCdnBaseUrl()).toString();
	return input.startsWith(prefix) && /^[a-z-]+\.min\.js$/.test(input.slice(prefix.length));
}
function isBlobURL(input) {
	return input.startsWith(`blob:${WINDOW.origin}/`);
}
function createScriptURL(input) {
	if (!isBlobURL(input) && !isReportDialogURL(input) && !isCdnBundleURL(input)) throw new TypeError(`Refusing to load ${input} as a BugTrack SDK script`);
	return input;
}
function createPolicy() {
	try {
		const policy = WINDOW.trustedTypes?.createPolicy(POLICY_NAME, { createScriptURL });
		if (policy) return policy;
	} catch (error) {
		DEBUG_BUILD && debug.warn(`Could not create the "${POLICY_NAME}" Trusted Types policy. Add it to your \`trusted-types\` CSP directive (with \`'allow-duplicates'\` if the policy is created more than once, e.g. by different SDK versions on the same page).`, error);
	}
	return { createScriptURL: (input) => input };
}
/**
* Returns `url` as a value for script URL sinks (`script.src`, `new Worker()`) on pages that enforce Trusted Types.
*
* This is a `TrustedScriptURL` (typed as `string`, like the sinks in the DOM lib) if the policy could be created, and
* the unchanged string otherwise. With a policy, it throws for URLs the SDK is not expected to load.
*/
function getTrustedScriptURL(url) {
	return getGlobalSingleton("trustedTypesPolicy", createPolicy).createScriptURL(url);
}
export { getCdnBaseUrl, getTrustedScriptURL };

//# sourceMappingURL=trustedTypes.js.map