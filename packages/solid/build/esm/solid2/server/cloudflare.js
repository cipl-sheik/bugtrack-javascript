import { addServerTimingTraceHeader, defineCloudflareOptions as defineCloudflareOptions$1 } from "@bugtrack/cloudflare";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, defineIntegration } from "@bugtrack/core";
import { solidServerErrorsIntegration } from "./errors.js";
import { solidServerObserveIntegration } from "./observe.js";
import { solidServerTracePropagationIntegration } from "./tracePropagation.js";
// src/solid2/server/cloudflare.ts
const serverTimingTraceHeaderIntegration = defineIntegration(() => ({
	name: "SolidServerTimingTraceHeader",
	setup: addServerTimingTraceHeader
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
	const getOptions = defineCloudflareOptions$1(optionsOrCallback);
	return (env) => {
		const options = getOptions(env);
		if (!options) return;
		const opts = { ..._INTERNAL_captureOptionsSetByUser(options) };
		if (opts.defaultIntegrations === void 0) {
			const userIntegrations = opts.integrations;
			opts.integrations = (defaults) => {
				const withSolid = [
					...defaults,
					solidServerErrorsIntegration(),
					solidServerTracePropagationIntegration(),
					solidServerObserveIntegration(),
					serverTimingTraceHeaderIntegration()
				];
				return typeof userIntegrations === "function" ? userIntegrations(withSolid) : [...withSolid, ...userIntegrations ?? []];
			};
		}
		applySdkMetadata(opts, "solid", ["solid", "cloudflare"]);
		return opts;
	};
};
export { defineCloudflareOptions };

//# sourceMappingURL=cloudflare.js.map