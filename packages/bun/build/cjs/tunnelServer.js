const require_runtime = require("./_virtual/_rolldown/runtime.js");
let node_http = require("node:http");
let node_https = require("node:https");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
node_http = require_runtime.__toESM(node_http);
node_https = require_runtime.__toESM(node_https);
// src/tunnelServer.ts
let hasPatchedBunServe = false;
let hasPatchedHttpServer = false;
/**
* Lets `Bun.serve` (including a default-exported server) and `node:http` servers answer managed tunnel requests
* before the app sees them. Nothing is answered unless the tunnel is on, through `serveTunnelIntegration` or a
* framework SDK. A server started before `init` isn't covered.
*/
function instrumentBunServers() {
	patchBunServe();
	patchHttpServer();
}
/**
* Answers tunnel requests ahead of every `Bun.serve` app, including after `server.reload`. Bun starts a
* default-exported server through the same global, so it's covered too.
*/
function patchBunServe() {
	if (hasPatchedBunServe) return;
	try {
		const originalServe = Bun.serve;
		Bun.serve = function(serveOptions) {
			const server = originalServe.call(this, withTunnel(serveOptions));
			try {
				const originalReload = server.reload.bind(server);
				server.reload = (reloadOptions) => originalReload(withTunnel(reloadOptions));
			} catch (error) {
				_bugtrack_core.debug.warn("BugTrack tunnel: could not wrap server.reload", error);
			}
			return server;
		};
		hasPatchedBunServe = true;
	} catch (error) {
		_bugtrack_core.debug.warn("BugTrack tunnel: could not patch Bun.serve", error);
	}
}
/**
* Adds a `POST` route per tunnel path and answers tunnel requests ahead of `fetch`, on a copy of the options. The app's
* own options stay as they were, so passing them again, e.g. to `server.reload`, doesn't wrap our wrappers. Returns
* the app's options if anything goes wrong, so the server still starts.
*
* Routes, not only `fetch`: Bun answers a POST under a `'/*'` HTML import or static `Response` without running any
* JavaScript, so only an exact route reaches the tunnel there. A `POST`-only route leaves every other method to the
* app's routes.
*/
function withTunnel(serveOptions) {
	try {
		if (!serveOptions || typeof serveOptions !== "object") return serveOptions;
		const patchedOptions = Object.create(Object.getPrototypeOf(serveOptions), Object.getOwnPropertyDescriptors(serveOptions));
		const userFetch = serveOptions.fetch;
		if (typeof userFetch === "function") setOption(patchedOptions, "fetch", function(request, server) {
			return (0, _bugtrack_core_server.handleServedTunnelRequest)(request) ?? userFetch.call(this, request, server);
		});
		const tunnelPaths = getTunnelRoutePaths();
		if (tunnelPaths.length) {
			const routes = { ...serveOptions.routes };
			for (const path of tunnelPaths) routes[path] = makeTunnelRoute(routes[path], userFetch);
			setOption(patchedOptions, "routes", routes);
		}
		return patchedOptions;
	} catch (error) {
		_bugtrack_core.debug.warn("BugTrack tunnel: could not add the tunnel to Bun.serve", error);
		return serveOptions;
	}
}
/**
* Sets an option on our copy as its own property, which also replaces an option the app's class reads through a
* getter.
*/
function setOption(options, name, value) {
	Object.defineProperty(options, name, {
		value,
		writable: true,
		enumerable: true,
		configurable: true
	});
}
/**
* The full tunnel paths, with and without a trailing slash, since Bun routes match exactly.
*/
function getTunnelRoutePaths() {
	const servedTunnel = (0, _bugtrack_core_server.getServedTunnel)();
	if (!servedTunnel) return [];
	const basePath = (0, _bugtrack_core.normalizeTunnelBasePath)(servedTunnel.basePath);
	return servedTunnel.paths.flatMap((path) => [`${basePath}${path}`, `${basePath}${path}/`]);
}
/**
* Our `POST` handler, merged with whatever the app has on the same path. An app route that is neither a handler nor
* a handler per method (a static `Response` or an HTML import) is left as it is.
*/
function makeTunnelRoute(existing, appFetch) {
	if (typeof existing === "function") {
		const appRoute = existing;
		return (request, server) => request.method === "POST" && (0, _bugtrack_core_server.handleServedTunnelRequest)(request) || appRoute(request, server);
	}
	if (existing !== void 0 && Object.getPrototypeOf(existing) !== Object.prototype) return existing;
	const methods = existing ?? {};
	const appPost = methods.POST;
	return {
		...methods,
		POST: (request, server) => (0, _bugtrack_core_server.handleServedTunnelRequest)(request) ?? toApp(request, server, appPost, appFetch)
	};
}
/**
* Where a POST on a tunnel path goes when the tunnel doesn't answer it. Bun can't hand a request back to its router,
* so the app's route on the same path, else `fetch`, else a 404.
*/
function toApp(request, server, appPost, appFetch) {
	if (appPost instanceof Response) return appPost.clone();
	if (typeof appPost === "function") return appPost(request, server);
	if (appFetch) return appFetch.call(server, request, server);
	return new Response("Not Found", { status: 404 });
}
/**
* Bun publishes no `http.server.request.start` channel, so the first request of each `node:http` server hands it to
* the same `emit` wrapper Node uses, then goes through it.
*/
function patchHttpServer() {
	if (hasPatchedHttpServer) return;
	hasPatchedHttpServer = true;
	const instrumented = /* @__PURE__ */ new WeakSet();
	for (const ServerClass of /* @__PURE__ */ new Set([node_http.Server, node_https.Server])) try {
		const originalEmit = ServerClass.prototype.emit;
		ServerClass.prototype.emit = function(event, ...args) {
			if (event === "request" && !instrumented.has(this)) {
				instrumented.add(this);
				(0, _bugtrack_server_utils.instrumentTunnelServer)({ server: this });
				return this.emit(event, ...args);
			}
			return originalEmit.call(this, event, ...args);
		};
	} catch (error) {
		_bugtrack_core.debug.warn("BugTrack tunnel: could not patch the node:http server", error);
	}
}
exports.instrumentBunServers = instrumentBunServers;

//# sourceMappingURL=tunnelServer.js.map