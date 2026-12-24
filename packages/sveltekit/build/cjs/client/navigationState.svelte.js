let $app_state = require("$app/state");
let svelte = require("svelte");
// src/client/navigationState.svelte.ts
/**
* Observes the current page's parameterized route id (`$app/state`'s `page.route.id`). Unlike Kit 2's
* `page` store, the rune isn't populated synchronously when the SDK sets up during `BugTrack.init`, so
* we react to it instead of reading it once. Used to upgrade the pageload span from `url` to `route`.
*/
function onPageRouteChange(callback) {
	return $effect.root(() => {
		$effect(() => {
			callback($app_state.page.route.id);
		});
	});
}
function onNavigationChange(callback) {
	return $effect.root(() => {
		$effect(() => {
			callback(_snapshot());
		});
	});
}
/**
* Reads the current navigation synchronously. `$effect`s are always batched to a microtask, which is
* too late to catch SvelteKit's synchronous data-request `fetch` at navigation start; a synchronous
* rune read lets us start the navigation span before that request so it propagates the right trace.
* The read is untracked: the `fetch` wrapper calls this from user code, often inside a `$effect`,
* and a tracked read would make that effect re-run on every navigation.
*/
function getCurrentNavigation() {
	return (0, svelte.untrack)(_snapshot);
}
function _snapshot() {
	if ($app_state.navigating.type === null) return null;
	return {
		complete: $app_state.navigating.complete,
		delta: $app_state.navigating.delta,
		from: $app_state.navigating.from,
		to: $app_state.navigating.to,
		type: $app_state.navigating.type,
		willUnload: $app_state.navigating.willUnload
	};
}
exports.getCurrentNavigation = getCurrentNavigation;
exports.onNavigationChange = onNavigationChange;
exports.onPageRouteChange = onPageRouteChange;

//# sourceMappingURL=navigationState.svelte.js.map