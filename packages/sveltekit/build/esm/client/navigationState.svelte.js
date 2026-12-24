import { navigating, page } from "$app/state";
import { untrack } from "svelte";
// src/client/navigationState.svelte.ts
/**
* Observes the current page's parameterized route id (`$app/state`'s `page.route.id`). Unlike Kit 2's
* `page` store, the rune isn't populated synchronously when the SDK sets up during `BugTrack.init`, so
* we react to it instead of reading it once. Used to upgrade the pageload span from `url` to `route`.
*/
function onPageRouteChange(callback) {
	return $effect.root(() => {
		$effect(() => {
			callback(page.route.id);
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
	return untrack(_snapshot);
}
function _snapshot() {
	if (navigating.type === null) return null;
	return {
		complete: navigating.complete,
		delta: navigating.delta,
		from: navigating.from,
		to: navigating.to,
		type: navigating.type,
		willUnload: navigating.willUnload
	};
}
export { getCurrentNavigation, onNavigationChange, onPageRouteChange };

//# sourceMappingURL=navigationState.svelte.js.map