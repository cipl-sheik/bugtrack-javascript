import { mergeProps, splitProps } from "solid-js";
import { createComponent } from "solid-js/web";
// src/server/solidrouter.ts
/** Pass-through component in case user didn't specify a root **/
function BugTrackDefaultRoot(props) {
	return props.children;
}
/**
* On the client, router hooks are used in the router's root render prop.
* This creates a matching structure that's purely pass-through to avoid hydration errors.
*/
function withBugTrackRouterRoot(Root) {
	const BugTrackRouterRoot = (props) => {
		return createComponent(Root, props);
	};
	return BugTrackRouterRoot;
}
/**
* On the client, router hooks are used to start navigation spans.
* This creates a matching structure that's purely pass-through to avoid hydration errors.
*/
function withBugTrackRouterRouting(Router) {
	const BugTrackRouter = (props) => {
		const [local, others] = splitProps(props, ["root"]);
		const Root = withBugTrackRouterRoot(local.root ? local.root : BugTrackDefaultRoot);
		return createComponent(Router, mergeProps({ root: Root }, others));
	};
	return BugTrackRouter;
}
export { withBugTrackRouterRouting };

//# sourceMappingURL=solidrouter.js.map