let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
// src/vite/vercelCrons.ts
/** Returns the cron jobs of `vercel.json` and of the Nitro config when the build runs on Vercel. */
function collectVercelCrons(rootDir, nitroOptions) {
	if (!process.env.VERCEL) return [];
	return [...(0, _bugtrack_bundler_plugins_core.readVercelCrons)(rootDir), ...getNitroVercelCrons(nitroOptions)];
}
/** The Vercel preset of Nitro writes these cron jobs to `.vercel/output/config.json`, not to `vercel.json`. */
function getNitroVercelCrons(nitroOptions) {
	const crons = nitroOptions.vercel?.config?.crons;
	return Array.isArray(crons) ? crons : [];
}
exports.collectVercelCrons = collectVercelCrons;

//# sourceMappingURL=vercelCrons.js.map