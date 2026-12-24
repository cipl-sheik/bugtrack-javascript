import { captureException } from "@bugtrack/core";
import { formatComponentName, generateComponentTrace } from "./vendor/components.js";
// src/errorhandler.ts
const attachErrorHandler = (app, options) => {
	const { errorHandler: originalErrorHandler } = app.config;
	app.config.errorHandler = (error, vm, lifecycleHook) => {
		const metadata = {
			componentName: formatComponentName(vm, false),
			lifecycleHook,
			trace: vm ? generateComponentTrace(vm) : ""
		};
		if (options?.attachProps !== false && vm) {
			if (vm.$options?.propsData) metadata.propsData = vm.$options.propsData;
			else if (vm.$props) metadata.propsData = vm.$props;
		}
		setTimeout(() => {
			captureException(error, {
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
export { attachErrorHandler };

//# sourceMappingURL=errorhandler.js.map