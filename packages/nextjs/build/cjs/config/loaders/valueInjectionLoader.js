let _bugtrack_bundler_plugins_loader_utils = require("@bugtrack/bundler-plugins/loader-utils");
let _bugtrack_core = require("@bugtrack/core");
// src/config/loaders/valueInjectionLoader.ts
/**
* Set values on the global/window object at the start of a module.
*
* Options:
*   - `values`: An object where the keys correspond to the keys of the global values to set and the values
*        correspond to the values of the values on the global object. Values must be JSON serializable.
*/
function valueInjectionLoader(userCode) {
	const { values } = "getOptions" in this ? this.getOptions() : this.query;
	this.cacheable(false);
	const injectedCode = ";" + Object.entries(values).map(([key, value]) => `globalThis["${key}"] = ${(0, _bugtrack_core.stringifyForCodeInjection)(value)};`).join("");
	const injectionIndex = (0, _bugtrack_bundler_plugins_loader_utils.getCodeInjectionPosition)(userCode);
	const codeToInject = injectionIndex === userCode.length ? `\n${injectedCode}` : injectedCode;
	return `${userCode.slice(0, injectionIndex)}${codeToInject}${userCode.slice(injectionIndex)}`;
}
exports.default = valueInjectionLoader;

//# sourceMappingURL=valueInjectionLoader.js.map