let _bugtrack_browser = require("@bugtrack/browser");
let solid_js = require("solid-js");
let solid_js_web = require("solid-js/web");
// src/errorboundary.ts
/**
* A higher-order component to wrap Solid's ErrorBoundary to capture exceptions.
*/
function withBugTrackErrorBoundary(ErrorBoundary) {
	const BugTrackErrorBoundary = (props) => {
		const [local, others] = (0, solid_js.splitProps)(props, ["fallback"]);
		const fallback = (error, reset) => {
			(0, _bugtrack_browser.captureException)(error, { mechanism: {
				handled: true,
				type: "auto.function.solid.error_boundary"
			} });
			const f = local.fallback;
			return typeof f === "function" ? f(error, reset) : f;
		};
		return (0, solid_js_web.createComponent)(ErrorBoundary, (0, solid_js.mergeProps)({ fallback }, others));
	};
	return BugTrackErrorBoundary;
}
exports.withBugTrackErrorBoundary = withBugTrackErrorBoundary;

//# sourceMappingURL=errorboundary.js.map