// src/rootInstrumentation.ts
const instrumentedApps = /* @__PURE__ */ new WeakSet();
/**
* The mixin hooks only check `$root === this` to detect the root component, so a self-referential
* stand-in works in place of the real instance, which does not exist yet at wrap time.
*/
function createRootViewModel() {
	const vm = { $props: {} };
	vm.$root = vm;
	return vm;
}
/**
* Records the `Application Render` and root component mount spans by wrapping `app.mount()`, for
* builds where the Options API is compiled out and `app.mixin()` is a silent no-op (Nuxt 5 default).
*
* Vue runs all `mounted` hooks before `mount()` returns, so the wrap covers the same window as the
* mixin's root hooks. Late mounts extend the span only when mixins are used: they record render activity
* from every component, while the `app.mount()` wrap only observes the root component.
*/
function instrumentAppMountWithoutMixin(app, mixins) {
	if (instrumentedApps.has(app)) return;
	const appWithMount = app;
	const originalMount = appWithMount.mount;
	if (typeof originalMount !== "function") return;
	const vm = createRootViewModel();
	instrumentedApps.add(app);
	const mountHooks = mixins;
	appWithMount.mount = function(...args) {
		mountHooks.beforeMount?.call(vm);
		try {
			return originalMount.apply(this, args);
		} finally {
			mountHooks.mounted?.call(vm);
		}
	};
}
exports.instrumentAppMountWithoutMixin = instrumentAppMountWithoutMixin;

//# sourceMappingURL=rootInstrumentation.js.map