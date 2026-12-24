const require_runtime = require("../_virtual/_rolldown/runtime.js");
let path = require("path");
let _bugtrack_core = require("@bugtrack/core");
path = require_runtime.__toESM(path, 1);
// src/integration/snippets.ts
/**
* Creates a snippet that imports a BugTrack.init file.
*/
function buildSdkInitFileImportSnippet(filePath) {
	return `import "${pathToPosix(filePath)}";`;
}
/**
* Creates a snippet that initializes BugTrack on the client by choosing
* default options.
*/
function buildClientSnippet(options, releaseFromGlobal = false) {
	return `import * as BugTrack from "@bugtrack/astro";

BugTrack.init({
  ${buildCommonInitOptions(options, releaseFromGlobal)}
  integrations: [${buildClientIntegrations(options)}],
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});`;
}
/**
* Creates a snippet that initializes BugTrack on the server by choosing
* default options.
*/
function buildServerSnippet(options) {
	return `import * as BugTrack from "@bugtrack/astro";

BugTrack.init({
  ${buildCommonInitOptions(options)}
});`;
}
const buildCommonInitOptions = (options, releaseFromGlobal = false) => {
	const release = options.release?.name ? (0, _bugtrack_core.stringifyForCodeInjection)(options.release.name) : "import.meta.env.PUBLIC_VERCEL_GIT_COMMIT_SHA";
	return `dsn: import.meta.env.PUBLIC_BUGTRACK_DSN,
  debug: ${options.debug ? true : false},
  environment: import.meta.env.PUBLIC_VERCEL_ENV,${releaseFromGlobal ? "" : `\n  release: ${release},`}
  tracesSampleRate: 1.0,`;
};
/**
* We don't include the `BrowserTracing` integration if `bundleSizeOptimizations.excludeTracing` is set.
* The `Replay` integration, however, is always included with default sample rates in the generated snippet.
*/
const buildClientIntegrations = (options) => {
	const integrations = [];
	if (!(0, _bugtrack_core.resolveExcludeTracing)(options.bundleSizeOptimizations?.excludeTracing).client) integrations.push("BugTrack.browserTracingIntegration()");
	integrations.push("BugTrack.replayIntegration()");
	return integrations.join(", ");
};
function pathToPosix(originalPath) {
	return originalPath.split(path.sep).join(path.posix.sep);
}
exports.buildClientSnippet = buildClientSnippet;
exports.buildSdkInitFileImportSnippet = buildSdkInitFileImportSnippet;
exports.buildServerSnippet = buildServerSnippet;

//# sourceMappingURL=snippets.js.map