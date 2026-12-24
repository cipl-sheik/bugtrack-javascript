import { normalizeTunnelBasePath, stringifyForCodeInjection } from "@bugtrack/core";
import { forwardTunnelRequest, setTunnelDefaults } from "@bugtrack/core/server";
import { getServerReleaseCode } from "./release.js";
// src/vite/tunnelRoute.ts
function validateStaticPath(path) {
	if (!path.startsWith("/") || path.includes("?") || path.includes("#")) throw new Error("[@bugtrack/tanstackstart-react] `tunnelRoute` static paths must start with `/` and must not contain query or hash segments.");
}
/**
* Maps `tunnelRoute` onto the options `serveTunnelIntegration` takes, so both are served the same way.
*/
function normalizeTunnelRouteOptions(options) {
	if (options === true) return {};
	if (typeof options === "string") {
		validateStaticPath(options);
		return { path: options };
	}
	if (options.path) validateStaticPath(options.path);
	return {
		path: options.path || void 0,
		allowedDsns: options.allowedDsns?.length ? options.allowedDsns : void 0
	};
}
const ROUTE_CONFLICT_KEYS = [
	"fullPath",
	"path",
	"id"
];
function hasRouteConflict(source, tunnelPath) {
	const literals = [`'${tunnelPath}'`, `"${tunnelPath}"`];
	return ROUTE_CONFLICT_KEYS.some((key) => literals.some((literal) => source.includes(`${key}: ${literal}`)));
}
/**
* Tells the client SDK which tunnel to use. The runtime serves it.
*/
function makeTunnelRoutePlugin(options, debug) {
	const { path } = normalizeTunnelRouteOptions(options);
	if (debug) console.log(`[@bugtrack/tanstackstart-react] Tunnel route: ${path ?? "derived from the DSN"}`);
	return {
		name: "bugtrack-tanstackstart-tunnel-route",
		config() {
			return { define: { __BUGTRACK_TANSTACKSTART_TUNNEL_ROUTE__: path ? stringifyForCodeInjection(path) : "true" } };
		},
		transform(source, id) {
			if (path && /[\\/]routeTree\.gen\.ts$/.test(id) && hasRouteConflict(source, path)) throw new Error(`[@bugtrack/tanstackstart-react] Cannot register managed tunnel route "${path}" because an existing TanStack Start route already uses that path.`);
			return null;
		}
	};
}
const START_BASE_PATH_DEFINE = "process.env.TSS_ROUTER_BASEPATH";
/**
* Reads the base path TanStack Start routes on and hands it to the client SDK and the server entry, so the
* managed tunnel is served under it without the user repeating it. Start resolves it from `router.basepath`, or from
* Vite's `base`, and defines it for every environment. This runs after Start's own `config` hook to see that define.
*/
function makeTunnelBasePathPlugin() {
	let basePath = "";
	return {
		plugin: {
			name: "bugtrack-tanstackstart-tunnel-base-path",
			enforce: "post",
			config(config) {
				const startBasePath = config.define?.[START_BASE_PATH_DEFINE];
				basePath = normalizeTunnelBasePath(typeof startBasePath === "string" ? parseDefine(startBasePath) : getRouterBasePathFromViteBase(config.base));
				return { define: { __BUGTRACK_TANSTACKSTART_TUNNEL_BASE_PATH__: stringifyForCodeInjection(basePath) } };
			}
		},
		getBasePath: () => basePath
	};
}
function parseDefine(value) {
	try {
		const parsed = JSON.parse(value);
		return typeof parsed === "string" ? parsed : void 0;
	} catch {
		return;
	}
}
function getRouterBasePathFromViteBase(base) {
	return base && !/^[a-z][a-z\d+.-]*:/i.test(base) && !base.startsWith("//") ? base : void 0;
}
const SDK_PACKAGE = "@bugtrack/tanstackstart-react";
const SERVER_ENTRY_ALIAS = "virtual:tanstack-start-server-entry";
const ORIGINAL_SERVER_ENTRY_QUERY = "?bugtrack-tunnel-original";
const RELEASE_MODULE_ID = "virtual:bugtrack-tanstackstart-release";
const RESOLVED_RELEASE_MODULE_ID = `\0${RELEASE_MODULE_ID}`;
const DEFAULT_SERVER_ENTRY = /\/react-start\/dist\/(?:plugin\/)?default-entry\/(?:esm\/)?server\.[jt]s$/;
/**
* Enables `tunnelRoute` when the TanStack Start server entry loads, under the base path Start routes on. The runtime
* then answers the tunnel requests before Start's own request middleware and routing.
*
* With a `release`, the server entry also sets it for the server SDK and writes it into each page for the client SDK.
*/
function makeServerEntryTunnelPlugin(tunnelRoute, getBasePath, release) {
	const normalizedTunnelOptions = tunnelRoute ? normalizeTunnelRouteOptions(tunnelRoute) : void 0;
	const tunnelOptions = normalizedTunnelOptions ? stringifyForCodeInjection(normalizedTunnelOptions) : "undefined";
	const serverEntryIds = /* @__PURE__ */ new Set();
	let root = "";
	return {
		name: "bugtrack-tanstackstart-server-entry-tunnel",
		enforce: "pre",
		resolveId(id) {
			return release && id === RELEASE_MODULE_ID ? RESOLVED_RELEASE_MODULE_ID : null;
		},
		configResolved(config) {
			root = normalizePath(config.root ?? "");
			const serverEntry = (Array.isArray(config.resolve.alias) ? config.resolve.alias : []).find((alias) => alias.find === SERVER_ENTRY_ALIAS);
			if (serverEntry) serverEntryIds.add(normalizePath(serverEntry.replacement));
		},
		configureServer() {
			setTunnelDefaults({
				tunnel: normalizedTunnelOptions,
				forward: forwardTunnelRequest,
				basePath: getBasePath()
			});
		},
		async load(id) {
			if (release && id === RESOLVED_RELEASE_MODULE_ID) return getServerReleaseCode(release);
			const normalizedId = normalizePath(id);
			if (!serverEntryIds.has(normalizedId) && !DEFAULT_SERVER_ENTRY.test(normalizedId)) return null;
			const original = stringifyForCodeInjection(`${id}${ORIGINAL_SERVER_ENTRY_QUERY}`);
			const resolved = await this.resolve(SDK_PACKAGE, `${root}/package.json`, { skipSelf: true });
			const sdk = resolved && !resolved.external ? resolved.id : SDK_PACKAGE;
			const setTunnelRoute = `setTunnelRoute(${tunnelOptions}, ${stringifyForCodeInjection(getBasePath())});\n`;
			if (!release) return `import { setTunnelRoute } from ${stringifyForCodeInjection(sdk)};
export * from ${original};
export { default } from ${original};
${setTunnelRoute}`;
			return `import ${stringifyForCodeInjection(RELEASE_MODULE_ID)};
import { _INTERNAL_addReleaseMetaTag as addReleaseMetaTag, setTunnelRoute } from ${stringifyForCodeInjection(sdk)};
import serverEntry from ${original};
export * from ${original};
export default addReleaseMetaTag(serverEntry, ${stringifyForCodeInjection(release)});
${setTunnelRoute}`;
		}
	};
}
function normalizePath(id) {
	return id.replace(/\\/g, "/");
}
export { makeServerEntryTunnelPlugin, makeTunnelBasePathPlugin, makeTunnelRoutePlugin, normalizeTunnelRouteOptions };

//# sourceMappingURL=tunnelRoute.js.map