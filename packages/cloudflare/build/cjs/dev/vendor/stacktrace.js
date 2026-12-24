let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
// src/vendor/stacktrace.ts
/**
* Stack line parser for Cloudflare Workers.
* This wraps node stack parser and adjusts root paths to match with source maps.
*
*/
function workersStackLineParser(getModule) {
	const [arg1, arg2] = (0, _bugtrack_core_server.nodeStackLineParser)(getModule);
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
	return (0, _bugtrack_core.basename)(filename, ".js");
}
/** Cloudflare Workers stack parser */
const defaultStackParser = (0, _bugtrack_core.createStackParser)(workersStackLineParser(getModule));
exports.defaultStackParser = defaultStackParser;
exports.getModule = getModule;

//# sourceMappingURL=stacktrace.js.map