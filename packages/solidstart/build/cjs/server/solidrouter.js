Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let solid_js = require("solid-js");
let solid_js_web = require("solid-js/web");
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
		return (0, solid_js_web.createComponent)(Root, props);
	};
	return BugTrackRouterRoot;
}
/**
* On the client, router hooks are used to start navigation spans.
* This creates a matching structure that's purely pass-through to avoid hydration errors.
*/
function withBugTrackRouterRouting(Router) {
	const BugTrackRouter = (props) => {
		const [local, others] = (0, solid_js.splitProps)(props, ["root"]);
		const Root = withBugTrackRouterRoot(local.root ? local.root : BugTrackDefaultRoot);
		return (0, solid_js_web.createComponent)(Router, (0, solid_js.mergeProps)({ root: Root }, others));
	};
	return BugTrackRouter;
}
exports.withBugTrackRouterRouting = withBugTrackRouterRouting;

//# sourceMappingURL=solidrouter.js.map