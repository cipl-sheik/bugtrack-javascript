const require_runtime = require("../_virtual/_rolldown/runtime.js");
let fs = require("fs");
let path = require("path");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/vite/detectAdapter.ts
/** Maps adapter.name from svelte.config.js to our SupportedSvelteKitAdapters */
const ADAPTER_NAME_MAP = {
	"@sveltejs/adapter-vercel": "vercel",
	"@sveltejs/adapter-node": "node",
	"@sveltejs/adapter-cloudflare": "cloudflare",
	"@sveltejs/adapter-auto": "auto"
};
/**
* Tries to detect the used adapter for SvelteKit.
* 1. If kitConfig is provided and has adapter.name, uses that (source of truth from SvelteKit itself).
* 2. Otherwise falls back to inferring from package.json dependencies.
* Returns the name of the adapter or 'other' if no supported adapter was found.
*
* @param kitConfig - Resolved SvelteKit config (e.g. from the kit config resolver). Pass `undefined` to skip config-based detection.
* @param debug - Whether to log detection result. Pass `undefined` for false.
*/
async function detectAdapter(kitConfig, debug) {
	const adapterName = kitConfig?.adapter?.name;
	if (adapterName && typeof adapterName === "string") {
		const mapped = ADAPTER_NAME_MAP[adapterName];
		if (mapped) {
			if (debug) console.log(`[BugTrack SvelteKit Plugin] Detected SvelteKit ${mapped} adapter from your SvelteKit config`);
			return mapped;
		}
		if (debug) console.warn(`[BugTrack SvelteKit Plugin] Detected unsupported adapter name ${adapterName} in your SvelteKit config. Please set the 'adapter' option manually`);
		return "other";
	}
	const pkgJson = await loadPackageJson();
	const allDependencies = pkgJson ? {
		...pkgJson.dependencies,
		...pkgJson.devDependencies
	} : {};
	const adapterPackage = Object.keys(ADAPTER_NAME_MAP).find((key) => allDependencies[key]);
	const adapter = adapterPackage && ADAPTER_NAME_MAP[adapterPackage] || "other";
	if (debug) {
		if (adapter === "other") console.warn("[BugTrack SvelteKit Plugin] Couldn't detect SvelteKit adapter. Please set the 'adapter' option manually.");
		else console.log(`[BugTrack SvelteKit Plugin] Detected SvelteKit ${adapter} adapter from \`package.json\``);
	}
	return adapter;
}
/**
* Imports the package.json file and returns the parsed JSON object.
*/
async function loadPackageJson() {
	const pkgFile = path.join(process.cwd(), "package.json");
	try {
		if (!fs.existsSync(pkgFile)) throw new Error(`File ${pkgFile} doesn't exist}`);
		const pkgJsonContent = (await fs.promises.readFile(pkgFile, "utf-8")).toString();
		return JSON.parse(pkgJsonContent);
	} catch (e) {
		console.warn("[BugTrack SvelteKit Plugin] Couldn't load package.json:", e);
		return;
	}
}
exports.detectAdapter = detectAdapter;

//# sourceMappingURL=detectAdapter.js.map