let _bugtrack_browser_utils = require("@bugtrack/browser-utils");
let _bugtrack_core = require("@bugtrack/core");
const require_helpers = require("../helpers.js");
// src/utils/lazyLoadIntegration.ts
/** Exported only for tests. */
const LAZY_LOADABLE_NAMES = [
	"replayIntegration",
	"replayCanvasIntegration",
	"feedbackIntegration",
	"feedbackModalIntegration",
	"feedbackScreenshotIntegration",
	"captureConsoleIntegration",
	"contextLinesIntegration",
	"linkedErrorsIntegration",
	"dedupeIntegration",
	"extraErrorDataIntegration",
	"graphqlClientIntegration",
	"httpClientIntegration",
	"reportingObserverIntegration",
	"rewriteFramesIntegration",
	"browserProfilingIntegration",
	"userTimingIntegration",
	"interactionsIntegration",
	"moduleMetadataIntegration"
];
const HYPHENATED_BUNDLES = {
	replayCanvasIntegration: "replay-canvas",
	feedbackModalIntegration: "feedback-modal",
	feedbackScreenshotIntegration: "feedback-screenshot"
};
function getBundleName(name) {
	return HYPHENATED_BUNDLES[name] || name.replace("Integration", "").toLowerCase();
}
const WindowWithMaybeIntegration = require_helpers.WINDOW;
/**
* Lazy load an integration from the CDN.
* Rejects if the integration cannot be loaded.
*/
async function lazyLoadIntegration(name, scriptNonce) {
	const bundle = LAZY_LOADABLE_NAMES.includes(name) ? getBundleName(name) : void 0;
	const bugtrackOnWindow = WindowWithMaybeIntegration.BugTrack = WindowWithMaybeIntegration.BugTrack || {};
	if (!bundle) throw new Error(`Cannot lazy load integration: ${name}`);
	const existing = bugtrackOnWindow[name];
	if (typeof existing === "function" && !("_isShim" in existing)) return existing;
	const url = getScriptURL(bundle);
	const script = require_helpers.WINDOW.document.createElement("script");
	script.src = (0, _bugtrack_browser_utils.getTrustedScriptURL)(url);
	script.crossOrigin = "anonymous";
	script.referrerPolicy = "strict-origin";
	if (scriptNonce) script.setAttribute("nonce", scriptNonce);
	const waitForLoad = new Promise((resolve, reject) => {
		script.addEventListener("load", () => resolve());
		script.addEventListener("error", reject);
	});
	const currentScript = require_helpers.WINDOW.document.currentScript;
	const parent = require_helpers.WINDOW.document.body || require_helpers.WINDOW.document.head || currentScript?.parentElement;
	if (parent) parent.appendChild(script);
	else throw new Error(`Could not find parent element to insert lazy-loaded ${name} script`);
	try {
		await waitForLoad;
	} catch {
		throw new Error(`Error when loading integration: ${name}`);
	}
	const integrationFn = bugtrackOnWindow[name];
	if (typeof integrationFn !== "function") throw new Error(`Could not load integration: ${name}`);
	return integrationFn;
}
function getScriptURL(bundle) {
	return new URL(`/${_bugtrack_core.SDK_VERSION}/${bundle}.min.js`, (0, _bugtrack_browser_utils.getCdnBaseUrl)()).toString();
}
exports.LAZY_LOADABLE_NAMES = LAZY_LOADABLE_NAMES;
exports.lazyLoadIntegration = lazyLoadIntegration;

//# sourceMappingURL=lazyLoadIntegration.js.map