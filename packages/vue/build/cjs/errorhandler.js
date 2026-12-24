let _bugtrack_core = require("@bugtrack/core");
const require_components = require("./vendor/components.js");
// src/errorhandler.ts
const attachErrorHandler = (app, options) => {
	const { errorHandler: originalErrorHandler } = app.config;
	app.config.errorHandler = (error, vm, lifecycleHook) => {
		const metadata = {
			componentName: require_components.formatComponentName(vm, false),
			lifecycleHook,
			trace: vm ? require_components.generateComponentTrace(vm) : ""
		};
		if (options?.attachProps !== false && vm) {
			if (vm.$options?.propsData) metadata.propsData = vm.$options.propsData;
			else if (vm.$props) metadata.propsData = vm.$props;
		}
		setTimeout(() => {
			(0, _bugtrack_core.captureException)(error, {
				captureContext: { contexts: { vue: metadata } },
				mechanism: {
					handled: !!originalErrorHandler,
					type: "auto.function.vue.error_handler"
				}
			});
		});
		if (typeof originalErrorHandler === "function" && app.config.errorHandler) originalErrorHandler.call(app, error, vm, lifecycleHook);
		else throw error;
	};
};
exports.attachErrorHandler = attachErrorHandler;

//# sourceMappingURL=errorhandler.js.map