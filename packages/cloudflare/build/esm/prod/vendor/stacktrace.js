import { basename, createStackParser } from "@bugtrack/core";
import { nodeStackLineParser } from "@bugtrack/core/server";
// src/vendor/stacktrace.ts
/**
* Stack line parser for Cloudflare Workers.
* This wraps node stack parser and adjusts root paths to match with source maps.
*
*/
function workersStackLineParser(getModule) {
	const [arg1, arg2] = nodeStackLineParser(getModule);
	const fn = (line) => {
		const result = arg2(line);
		if (result) {
			const filename = result.filename;
			result.abs_path = filename !== void 0 && !filename.startsWith("/") ? `/${filename}` : filename;
			result.in_app = filename !== void 0;
		}
		return result;
	};
	return [arg1, fn];
}
/**
* Gets the module from filename.
*
* @param filename
* @returns Module name
*/
function getModule(filename) {
	if (!filename) return;
	return basename(filename, ".js");
}
/** Cloudflare Workers stack parser */
const defaultStackParser = createStackParser(workersStackLineParser(getModule));
export { defaultStackParser, getModule };

//# sourceMappingURL=stacktrace.js.map