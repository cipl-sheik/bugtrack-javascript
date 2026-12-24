Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _solidjs_router = require("@solidjs/router");
let solid_js = require("solid-js");
let solid_js_web = require("solid-js/web");
const require_solidrouter_shared = require("./solidrouter-shared.js");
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
		const spanUpdater = require_solidrouter_shared.createRouterSpanUpdater();
		(0, _solidjs_router.useBeforeLeave)(({ to }) => {
			spanUpdater.onBeforeLeave(to);
		});
		const location = (0, _solidjs_router.useLocation)();
		const matches = (0, _solidjs_router.useCurrentMatches)();
		(0, solid_js.createEffect)(() => {
			spanUpdater.onRouteChange({
				pathname: location.pathname,
				search: location.search,
				hash: location.hash
			}, matches());
		});
		return (0, solid_js_web.createComponent)(Root, props);
	};
	return BugTrackRouterRoot;
}
/**
* A higher-order component to instrument Solid Router to create navigation spans.
*/
function withBugTrackRouterRouting(Router) {
	const BugTrackRouter = (props) => {
		const [local, others] = (0, solid_js.splitProps)(props, ["root"]);
		const Root = withBugTrackRouterRoot(local.root ? local.root : BugTrackDefaultRoot);
		return (0, solid_js_web.createComponent)(Router, (0, solid_js.mergeProps)({ root: Root }, others));
	};
	return BugTrackRouter;
}
exports.solidRouterBrowserTracingIntegration = require_solidrouter_shared.solidRouterBrowserTracingIntegration;
exports.withBugTrackRouterRouting = withBugTrackRouterRouting;

//# sourceMappingURL=solidrouter.js.map