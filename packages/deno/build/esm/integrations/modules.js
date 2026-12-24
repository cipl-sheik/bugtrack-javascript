import { fileURLToPath } from "node:url";
import { defineIntegration, dirname, join } from "@bugtrack/core";
import { collectInstalledModules } from "@bugtrack/core/server";
// src/integrations/modules.ts
/** Reads only with granted permission, so it never prompts. */
function readFile(path) {
	try {
		if (Deno.permissions.querySync({
			name: "read",
			path
		}).state === "granted") return Deno.readTextFileSync(path);
	} catch {}
}
/** Exact versions of the `jsr:` and `npm:` specifiers in the nearest `deno.lock` (versions 3 to 5). */
function getDenoLockModules(startDir) {
	const modules = {};
	for (let dir = startDir, prev = ""; dir !== prev && dir !== "."; prev = dir, dir = dirname(dir)) {
		const content = readFile(join(dir, "deno.lock"));
		if (content) {
			try {
				const lock = JSON.parse(content);
				for (const [specifier, resolved] of Object.entries(lock.specifiers || lock.packages?.specifiers || {})) {
					const name = /^(?:npm|jsr):(@?[^@]+)@/.exec(specifier)?.[1];
					const version = typeof resolved === "string" && resolved.replace(/^(?:npm|jsr):@?[^@]+@/, "").split("_")[0];
					if (name && version) modules[name] = version;
				}
			} catch {}
			break;
		}
	}
	return modules;
}
function collectModules() {
	const entryPath = Deno.mainModule.startsWith("file:") ? fileURLToPath(Deno.mainModule) : void 0;
	const cwd = Deno.cwd();
	const modules = collectInstalledModules({
		readFile,
		entryPath,
		cwd
	});
	const startDir = (entryPath ? dirname(entryPath.replace(/\\/g, "/")) : cwd.replace(/\\/g, "/")) || ".";
	return {
		...modules,
		...getDenoLockModules(startDir)
	};
}
const _modulesIntegration = (() => {
	let modules;
	return {
		name: "Modules",
		processEvent(event) {
			modules = modules || collectModules();
			event.modules = {
				...event.modules,
				...modules
			};
			return event;
		}
	};
});
/**
* Adds the app's packages and versions to events, from `deno.lock` and from `package.json` and `node_modules`.
*/
const modulesIntegration = defineIntegration(_modulesIntegration);
export { modulesIntegration };

//# sourceMappingURL=modules.js.map