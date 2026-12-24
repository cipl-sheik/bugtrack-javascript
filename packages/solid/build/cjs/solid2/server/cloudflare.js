let _bugtrack_cloudflare = require("@bugtrack/cloudflare");
let _bugtrack_core = require("@bugtrack/core");
const require_errors = require("./errors.js");
const require_observe = require("./observe.js");
const require_tracePropagation = require("./tracePropagation.js");
// src/solid2/server/cloudflare.ts
const serverTimingTraceHeaderIntegration = (0, _bugtrack_core.defineIntegration)(() => ({
	name: "SolidServerTimingTraceHeader",
	setup: _bugtrack_cloudflare.addServerTimingTraceHeader
}));
/**
* Defines the BugTrack options for a Solid 2 app on Cloudflare Workers, like `defineCloudflareOptions` of
* `@bugtrack/cloudflare`, and adds Solid's server integrations to the default integrations.
*
* @example
* ```ts
* // instrument.server.ts
* import { defineCloudflareOptions } from '@bugtrack/solid/solid2/cloudflare';
*
* export default defineCloudflareOptions(env => ({
*   dsn: env.BUGTRACK_DSN,
*   tracesSampleRate: 1.0,
* }));
* ```
*/
const defineCloudflareOptions = (optionsOrCallback) => {
	const getOptions = (0, _bugtrack_cloudflare.defineCloudflareOptions)(optionsOrCallback);
	return (env) => {
		const options = getOptions(env);
		if (!options) return;
		const opts = { ...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options) };
		if (opts.defaultIntegrations === void 0) {
			const userIntegrations = opts.integrations;
			opts.integrations = (defaults) => {
				const withSolid = [
					...defaults,
					require_errors.solidServerErrorsIntegration(),
					require_tracePropagation.solidServerTracePropagationIntegration(),
					require_observe.solidServerObserveIntegration(),
					serverTimingTraceHeaderIntegration()
				];
				return typeof userIntegrations === "function" ? userIntegrations(withSolid) : [...withSolid, ...userIntegrations ?? []];
			};
		}
		(0, _bugtrack_core.applySdkMetadata)(opts, "solid", ["solid", "cloudflare"]);
		return opts;
	};
};
exports.defineCloudflareOptions = defineCloudflareOptions;

//# sourceMappingURL=cloudflare.js.map