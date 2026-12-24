import { getRouteProvider, setRouteProvider } from "@bugtrack/browser";
import { GLOBAL_OBJ, consoleSandbox, defineIntegration, hasSpansEnabled } from "@bugtrack/core";
import { DEFAULT_HOOKS, DEFAULT_ROOT_SPAN_TIMEOUT } from "./constants.js";
import { DEBUG_BUILD } from "./debug-build.js";
import { attachErrorHandler } from "./errorhandler.js";
import { instrumentAppMountWithoutMixin } from "./rootInstrumentation.js";
import { captureRouterFromVue, createVueRouteProvider, getRouterFromApp } from "./routeProvider.js";
import { createTracingMixins } from "./tracing.js";
// src/integration.ts
const DEFAULT_CONFIG = {
	Vue: GLOBAL_OBJ.Vue,
	attachProps: true,
	attachErrorHandler: true,
	tracingOptions: {
		hooks: DEFAULT_HOOKS,
		timeout: DEFAULT_ROOT_SPAN_TIMEOUT,
		trackComponents: false
	}
};
const INTEGRATION_NAME = "Vue";
/**
* Captures errors from Vue components (Vue 2 and 3) and traces component lifecycles. Call `BugTrack.init` before
* `app.mount()`.
*/
const vueIntegration = defineIntegration((integrationOptions = {}) => {
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			const options = {
				...DEFAULT_CONFIG,
				...client.getOptions(),
				...integrationOptions
			};
			if (!options.Vue && !options.app) {
				consoleSandbox(() => {
					console.warn("[@bugtrack/vue]: Misconfigured SDK. Vue specific errors will not be captured. Update your `BugTrack.init` call with an appropriate config option: `app` (Application Instance - Vue 3) or `Vue` (Vue Constructor - Vue 2).");
				});
				return;
			}
			if (!getRouteProvider(client)) {
				const { app, Vue } = options;
				const getRouter = app ? () => getRouterFromApp(app) : captureRouterFromVue(Vue);
				setRouteProvider(createVueRouteProvider(getRouter), client);
			}
			if (options.app) (Array.isArray(options.app) ? options.app : [options.app]).forEach((app) => vueInit(app, options));
			else if (options.Vue) vueInit(options.Vue, options);
		}
	};
});
const vueInit = (app, options) => {
	if (DEBUG_BUILD) {
		if (app._instance?.isMounted === true) consoleSandbox(() => {
			console.warn("[@bugtrack/vue]: Misconfigured SDK. Vue app is already mounted. Make sure to call `app.mount()` after `BugTrack.init()`.");
		});
	}
	if (options.attachErrorHandler) attachErrorHandler(app, options);
	if (hasSpansEnabled(options)) {
		const mixins = createTracingMixins(options.tracingOptions);
		app.mixin(mixins);
		if (!mixinWasApplied(app, mixins)) {
			instrumentAppMountWithoutMixin(app, mixins);
			warnAboutLostComponentTracking(app, options.tracingOptions);
		}
	}
};
/**
* Reads back whether Vue accepted the mixin, because `app.mixin()` fails silently when the Options
* API is disabled (the Nuxt 5 default). A Vue 2 constructor has no `_context` and no Options API
* flag, so the mixin always applies there.
*
* See: https://github.com/vuejs/core/blob/v3.5.41/packages/runtime-core/src/apiCreateApp.ts
*/
function mixinWasApplied(app, mixin) {
	const mixins = app._context?.mixins;
	return !mixins || mixins.includes(mixin);
}
/**
* Warns only when the dropped mixin loses component tracking the user opted into. The default
* spans still work through the `app.mount()` wrap, so a default config stays silent.
*/
function warnAboutLostComponentTracking(app, tracingOptions) {
	const trackComponents = tracingOptions?.trackComponents;
	if (!(trackComponents === true || Array.isArray(trackComponents) && trackComponents.length > 0)) return;
	const fix = "$nuxt" in app ? "Set `vue: { optionsApi: true }` in your `nuxt.config.ts`." : "Set `__VUE_OPTIONS_API__` to `true` in the `define` config of your bundler.";
	consoleSandbox(() => {
		console.warn(`[@bugtrack/vue]: The Vue Options API is disabled (\`__VUE_OPTIONS_API__: false\`). BugTrack still records the \`Application Render\` and root component mount spans, but component tracking (\`trackComponents\`) needs the Options API. ${fix}`);
	});
}
export { vueIntegration };

//# sourceMappingURL=integration.js.map