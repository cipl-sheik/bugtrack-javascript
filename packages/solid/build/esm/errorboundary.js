import { captureException } from "@bugtrack/browser";
import { mergeProps, splitProps } from "solid-js";
import { createComponent } from "solid-js/web";
// src/errorboundary.ts
/**
* A higher-order component to wrap Solid's ErrorBoundary to capture exceptions.
*/
function withBugTrackErrorBoundary(ErrorBoundary) {
	const BugTrackErrorBoundary = (props) => {
		const [local, others] = splitProps(props, ["fallback"]);
		const fallback = (error, reset) => {
			captureException(error, { mechanism: {
				handled: true,
				type: "auto.function.solid.error_boundary"
			} });
			const f = local.fallback;
			return typeof f === "function" ? f(error, reset) : f;
		};
		return createComponent(ErrorBoundary, mergeProps({ fallback }, others));
	};
	return BugTrackErrorBoundary;
}
export { withBugTrackErrorBoundary };

//# sourceMappingURL=errorboundary.js.map