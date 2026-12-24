import { SERVER_ADDRESS } from "@bugtrack/conventions/attributes";
import { SDK_VERSION } from "@bugtrack/core";
import { ServerRuntimeClient } from "@bugtrack/core/server";
import { registerDiagnosticsChannelInjection } from "@bugtrack/server-runtime-injection/register";
import { setAsyncLocalStorageAsyncContextStrategy } from "@bugtrack/server-utils";
import process from "node:process";
import _defineProperty from "./_virtual/_@oxc-project_runtime@0.162.0/helpers/esm/defineProperty.js";
// src/client.ts
const DEFAULT_CLIENT_REPORT_FLUSH_INTERVAL_MS = 6e4;
function getHostName() {
	if (!Deno.permissions.querySync) return;
	return Deno.permissions.querySync({
		name: "sys",
		kind: "hostname"
	}).state === "granted" ? Deno.hostname() : void 0;
}
/**
* The BugTrack Deno SDK Client.
*
* @see DenoClientOptions for documentation on configuration options.
* @see BugTrackClient for usage documentation.
*/
var DenoClient = class extends ServerRuntimeClient {
	/**
	* Creates a new Deno SDK instance.
	* @param options Configuration options for this SDK.
	*/
	constructor(options) {
		options._metadata = options._metadata || {};
		options._metadata.sdk = options._metadata.sdk || {
			name: "bugtrack.javascript.deno",
			packages: [{
				name: "denoland:bugtrack",
				version: SDK_VERSION
			}],
			version: SDK_VERSION
		};
		const serverName = options.serverName || getHostName();
		const clientOptions = {
			...options,
			platform: "javascript",
			runtime: {
				name: "deno",
				version: Deno.version.deno
			},
			serverName
		};
		super(clientOptions);
		_defineProperty(this, "_onExitFlushListener", void 0);
		_defineProperty(this, "_clientReportInterval", void 0);
		this._onExitFlushListener = () => {
			this.emit("flush");
			if (this.getOptions().sendClientReports) this._flushOutcomes();
		};
		if (serverName) this.on("beforeCaptureLog", (log) => {
			log.attributes = {
				...log.attributes,
				[SERVER_ADDRESS]: serverName
			};
		});
		process.on("beforeExit", this._onExitFlushListener);
		globalThis.addEventListener("unload", this._onExitFlushListener);
		if ((typeof __BUGTRACK_CHANNEL_INJECTION__ === "undefined" || __BUGTRACK_CHANNEL_INJECTION__) && options.enableRuntimeChannelInjection !== false) registerDiagnosticsChannelInjection();
	}
	/** @inheritDoc */
	init() {
		setAsyncLocalStorageAsyncContextStrategy();
		super.init();
	}
	/** @inheritDoc */
	async close(timeout) {
		if (this._clientReportInterval !== void 0) clearInterval(this._clientReportInterval);
		if (this._onExitFlushListener) {
			process.off("beforeExit", this._onExitFlushListener);
			globalThis.removeEventListener("unload", this._onExitFlushListener);
		}
		return super.close(timeout);
	}
	/**
	* Starts sending client reports on an interval. The exit listener and `flush()` send them too.
	*
	* `BugTrack.init()` calls this; a directly constructed client must call it itself. It is not in the
	* constructor, so that creating many clients does not leak intervals. Call `close()` on a client
	* that is no longer used.
	*/
	startClientReportTracking() {
		const options = this.getOptions();
		if (!options.sendClientReports) return;
		this._clientReportInterval = setInterval(() => {
			this._flushOutcomes();
		}, options.clientReportFlushInterval ?? DEFAULT_CLIENT_REPORT_FLUSH_INTERVAL_MS);
		Deno.unrefTimer(this._clientReportInterval);
	}
};
export { DenoClient };

//# sourceMappingURL=client.js.map