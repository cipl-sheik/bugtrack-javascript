import MagicString from "magic-string";
import { stringifyForCodeInjection } from "@bugtrack/core";
// src/preprocessors.ts
const defaultComponentTrackingOptions = {
	trackComponents: true,
	trackInit: true,
	trackUpdates: false
};
const FIRST_PASS_COMPONENT_TRACKING_PREPROC_ID = "FIRST_PASS_COMPONENT_TRACKING_PREPROCESSOR";
/**
* Svelte Preprocessor to inject BugTrack performance monitoring related code
* into Svelte components.
*/
function componentTrackingPreprocessor(options) {
	const mergedOptions = {
		...defaultComponentTrackingOptions,
		...options
	};
	const visitedFiles = /* @__PURE__ */ new Set();
	const visitedFilesMarkup = /* @__PURE__ */ new Set();
	return {
		markup: ({ content, filename }) => {
			const finalFilename = filename || "unknown";
			if (shouldInjectFunction(mergedOptions.trackComponents, finalFilename, {}, visitedFilesMarkup) && !hasScriptTag(content)) {
				const s = new MagicString(content);
				s.prepend("<script>\n<\/script>\n");
				return {
					code: s.toString(),
					map: s.generateMap().toString()
				};
			}
			return { code: content };
		},
		script: ({ content, filename, attributes }) => {
			const finalFilename = filename || "unknown";
			if (!shouldInjectFunction(mergedOptions.trackComponents, finalFilename, attributes, visitedFiles)) return { code: content };
			const { trackInit, trackUpdates } = mergedOptions;
			const trackComponentOptions = {
				trackInit,
				trackUpdates,
				componentName: getBaseName(finalFilename)
			};
			const importStmt = "import { trackComponent } from \"@bugtrack/svelte\";\n";
			const functionCall = `trackComponent(${stringifyForCodeInjection(trackComponentOptions)});\n`;
			const s = new MagicString(content);
			s.prepend(functionCall).prepend(importStmt);
			return {
				code: s.toString(),
				map: s.generateMap().toString()
			};
		},
		bugtrackId: FIRST_PASS_COMPONENT_TRACKING_PREPROC_ID
	};
}
function shouldInjectFunction(trackComponents, filename, attributes, visitedFiles) {
	if (visitedFiles.has(filename)) return false;
	visitedFiles.add(filename);
	if (attributes.module || attributes.context === "module") return false;
	if (!trackComponents) return false;
	if (Array.isArray(trackComponents)) {
		const componentName = getBaseName(filename);
		return trackComponents.some((allowed) => allowed === componentName);
	}
	return true;
}
function getBaseName(filename) {
	const segments = filename.split("/");
	return segments[segments.length - 1].replace(".svelte", "");
}
function hasScriptTag(content) {
	return /<script(\s[^]*?)?(?:>([^]*?)<\/script\s*>|\/>)/gi.test(content);
}
export { FIRST_PASS_COMPONENT_TRACKING_PREPROC_ID, componentTrackingPreprocessor, defaultComponentTrackingOptions };

//# sourceMappingURL=preprocessors.js.map