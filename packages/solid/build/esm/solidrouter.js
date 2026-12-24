import { useBeforeLeave, useCurrentMatches, useLocation } from "@solidjs/router";
import { createEffect, mergeProps, splitProps } from "solid-js";
import { createComponent } from "solid-js/web";
import { createRouterSpanUpdater, solidRouterBrowserTracingIntegration } from "./solidrouter-shared.js";
// src/solidrouter.ts
/** Pass-through component in case user didn't specify a root **/
function BugTrackDefaultRoot(props) {
	return props.children;
}
/**
* Unfortunately, we cannot use router hooks directly in the Router, so we
* need to wrap the `root` prop to instrument navigation.
*/
function withBugTrackRouterRoot(Root) {
	const BugTrackRouterRoot = (props) => {
		const spanUpdater = createRouterSpanUpdater();
		useBeforeLeave(({ to }) => {
			spanUpdater.onBeforeLeave(to);
		});
		const location = useLocation();
		const matches = useCurrentMatches();
		createEffect(() => {
			spanUpdater.onRouteChange({
				pathname: location.pathname,
				search: location.search,
				hash: location.hash
			}, matches());
		});
		return createComponent(Root, props);
	};
	return BugTrackRouterRoot;
}
/**
* A higher-order component to instrument Solid Router to create navigation spans.
*/
function withBugTrackRouterRouting(Router) {
	const BugTrackRouter = (props) => {
		const [local, others] = splitProps(props, ["root"]);
		const Root = withBugTrackRouterRoot(local.root ? local.root : BugTrackDefaultRoot);
		return createComponent(Router, mergeProps({ root: Root }, others));
	};
	return BugTrackRouter;
}
export { solidRouterBrowserTracingIntegration, withBugTrackRouterRouting };

//# sourceMappingURL=solidrouter.js.map