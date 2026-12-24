import { getCodeInjectionPosition } from "@bugtrack/bundler-plugins/loader-utils";
import { stringifyForCodeInjection } from "@bugtrack/core";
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
	const injectedCode = `;!function(){try{var e="undefined"!=typeof globalThis?globalThis:"undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:{};e._bugtrackModuleMetadata=e._bugtrackModuleMetadata||{},e._bugtrackModuleMetadata[(new e.Error).stack]=Object.assign({},e._bugtrackModuleMetadata[(new e.Error).stack],${stringifyForCodeInjection({ [`_bugtrackBundlerPluginAppKey:${applicationKey}`]: true })});}catch(e){}}();`;
	const injectionIndex = getCodeInjectionPosition(userCode);
	const codeToInject = injectionIndex === userCode.length ? `\n${injectedCode}` : injectedCode;
	return `${userCode.slice(0, injectionIndex)}${codeToInject}${userCode.slice(injectionIndex)}`;
}
export { moduleMetadataInjectionLoader as default };

//# sourceMappingURL=moduleMetadataInjectionLoader.js.map