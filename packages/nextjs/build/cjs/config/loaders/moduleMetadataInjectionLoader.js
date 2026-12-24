let _bugtrack_bundler_plugins_loader_utils = require("@bugtrack/bundler-plugins/loader-utils");
let _bugtrack_core = require("@bugtrack/core");
// src/config/loaders/moduleMetadataInjectionLoader.ts
/**
* Inject `_bugtrackModuleMetadata` into every module so that the
* `thirdPartyErrorFilterIntegration` can tell first-party code from
* third-party code.
*
* This is the Turbopack equivalent of what `@bugtrack/bundler-plugins/webpack` does
* via its `moduleMetadata` option.
*
* Options:
*   - `applicationKey`: The application key used to tag first-party modules.
*/
function moduleMetadataInjectionLoader(userCode) {
	const { applicationKey } = "getOptions" in this ? this.getOptions() : this.query;
	this.cacheable(false);
	const injectedCode = `;!function(){try{var e="undefined"!=typeof globalThis?globalThis:"undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:{};e._bugtrackModuleMetadata=e._bugtrackModuleMetadata||{},e._bugtrackModuleMetadata[(new e.Error).stack]=Object.assign({},e._bugtrackModuleMetadata[(new e.Error).stack],${(0, _bugtrack_core.stringifyForCodeInjection)({ [`_bugtrackBundlerPluginAppKey:${applicationKey}`]: true })});}catch(e){}}();`;
	const injectionIndex = (0, _bugtrack_bundler_plugins_loader_utils.getCodeInjectionPosition)(userCode);
	const codeToInject = injectionIndex === userCode.length ? `\n${injectedCode}` : injectedCode;
	return `${userCode.slice(0, injectionIndex)}${codeToInject}${userCode.slice(injectionIndex)}`;
}
exports.default = moduleMetadataInjectionLoader;

//# sourceMappingURL=moduleMetadataInjectionLoader.js.map