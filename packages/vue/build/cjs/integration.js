let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
const require_constants = require("./constants.js");
const require_debug_build = require("./debug-build.js");
const require_errorhandler = require("./errorhandler.js");
const require_rootInstrumentation = require("./rootInstrumentation.js");
const require_routeProvider = require("./routeProvider.js");
const require_tracing = require("./tracing.js");
// src/integration.ts
const DEFAULT_CONFIG = {
	Vue: _bugtrack_core.GLOBAL_OBJ.Vue,
	attachProps: true,
	attachErrorHandler: true,
	tracingOptions: {
		hooks: require_constants.DEFAULT_HOOKS,
		timeout: require_constants.DEFAULT_ROOT_SPAN_TIMEOUT,
		trackComponents: false
	}
};
const INTEGRATION_NAME = "Vue";
/**
* Captures errors from Vue components (Vue 2 and 3) and traces component lifecycles. Call `BugTrack.init` before
* `app.mount()`.
*/
const vueIntegration = (0, _bugtrack_core.defineIntegration)((integrationOptions = {}) => {
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			const options = {
				...DEFAULT_CONFIG,
				...client.getOptions(),
				...integrationOptions
			};
			if (!options.Vue && !options.app) {
				(0, _bugtrack_core.consoleSandbox)(() => {
					console.warn("[@bugtrack/vue]: Misconfigured SDK. Vue specific errors will not be captured. Update your `BugTrack.init` call with an appropriate config option: `app` (Application Instance - Vue 3) or `Vue` (Vue Constructor - Vue 2).");
				});
				return;
			}
			if (!(0, _bugtrack_browser.getRouteProvider)(client)) {
				const { app, Vue } = options;
				const getRouter = app ? () => require_routeProvider.getRouterFromApp(app) : require_routeProvider.captureRouterFromVue(Vue);
				(0, _bugtrack_browser.setRouteProvider)(require_routeProvider.createVueRouteProvider(getRouter), client);
			}
			if (options.app) (Array.isArray(options.app) ? options.app : [options.app]).forEach((app) => vueInit(app, options));
			else if (options.Vue) vueInit(options.Vue, options);
		}
	};
});
const vueInit = (app, options) => {
	if (require_debug_build.DEBUG_BUILD) {
		if (app._instance?.isMounted === true) (0, _bugtrack_core.consoleSandbox)(() => {
			console.warn("[@bugtrack/vue]: Misconfigured SDK. Vue app is already mounted. Make sure to call `app.mount()` after `BugTrack.init()`.");
		});
	}
	if (options.attachErrorHandler) require_errorhandler.attachErrorHandler(app, options);
	if ((0, _bugtrack_core.hasSpansEnabled)(options)) {
		const mixins = require_tracing.createTracingMixins(options.tracingOptions);
		app.mixin(mixins);
		if (!mixinWasApplied(app, mixins)) {
			require_rootInstrumentation.instrumentAppMountWithoutMixin(app, mixins);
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
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.warn(`[@bugtrack/vue]: The Vue Options API is disabled (\`__VUE_OPTIONS_API__: false\`). BugTrack still records the \`Application Render\` and root component mount spans, but component tracking (\`trackComponents\`) needs the Options API. ${fix}`);
	});
}
exports.vueIntegration = vueIntegration;

//# sourceMappingURL=integration.js.map