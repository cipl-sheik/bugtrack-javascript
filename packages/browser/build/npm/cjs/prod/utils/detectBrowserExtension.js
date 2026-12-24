let _bugtrack_browser_utils = require("@bugtrack/browser-utils");
let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../debug-build.js");
const require_helpers = require("../helpers.js");
// src/utils/detectBrowserExtension.ts
/**
* Returns true if the SDK is running in an embedded browser extension.
* Stand-alone browser extensions (which do not share the same data as the main browser page) are fine.
*/
function checkAndWarnIfIsEmbeddedBrowserExtension() {
	if (_isEmbeddedBrowserExtension()) {
		if (require_debug_build.DEBUG_BUILD) (0, _bugtrack_core.consoleSandbox)(() => {
			console.error("[BugTrack] You cannot use BugTrack.init() in a browser extension, see: https://docs.bugtrack.io/platforms/javascript/best-practices/browser-extensions/");
		});
		return true;
	}
	return false;
}
function _isEmbeddedBrowserExtension() {
	if (typeof require_helpers.WINDOW.window === "undefined") return false;
	const _window = require_helpers.WINDOW;
	if (_window.nw) return false;
	if (!(_window["chrome"] || _window["browser"])?.runtime?.id) return false;
	const href = (0, _bugtrack_browser_utils.getLocationHref)();
	return !(require_helpers.WINDOW === require_helpers.WINDOW.top && /^(?:chrome-extension|moz-extension|ms-browser-extension|safari-web-extension):\/\//.test(href));
}
exports.checkAndWarnIfIsEmbeddedBrowserExtension = checkAndWarnIfIsEmbeddedBrowserExtension;

//# sourceMappingURL=detectBrowserExtension.js.map