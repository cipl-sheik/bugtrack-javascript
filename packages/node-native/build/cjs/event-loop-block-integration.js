let node_util_types = require("node:util/types");
let node_worker_threads = require("node:worker_threads");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node_native_stacktrace = require("@bugtrack/node-native-stacktrace");
require("./common.js");
// src/event-loop-block-integration.ts
const INTEGRATION_NAME = "ThreadBlocked";
const DEFAULT_THRESHOLD_MS = 1e3;
function log(message, ...args) {
	_bugtrack_core.debug.log(`[BugTrack Event Loop Blocked] ${message}`, ...args);
}
/**
* Gets contexts by calling all event processors. This shouldn't be called until all integrations are setup
*/
async function getContexts(client) {
	let event = { message: INTEGRATION_NAME };
	const eventHint = {};
	for (const processor of client.getEventProcessors()) {
		if (event === null) break;
		event = await processor(event, eventHint);
	}
	return event?.contexts || {};
}
function getLocalScopeData() {
	const globalScope = (0, _bugtrack_core.getGlobalScope)().getScopeData();
	const currentScope = (0, _bugtrack_core.getCurrentScope)().getScopeData();
	(0, _bugtrack_core.mergeScopeData)(globalScope, currentScope);
	return globalScope;
}
function poll(enabled, clientOptions) {
	try {
		const currentSession = (0, _bugtrack_core.getIsolationScope)().getSession();
		const session = currentSession ? {
			...currentSession,
			toJSON: void 0
		} : void 0;
		const scope = getLocalScopeData();
		(0, _bugtrack_node_native_stacktrace.threadPoll)(enabled, {
			session,
			scope,
			debugImages: (0, _bugtrack_core.getFilenameToDebugIdMap)(clientOptions.stackParser)
		});
	} catch {}
}
/**
* Starts polling
*/
function startPolling(client, integrationOptions) {
	if (client.asyncLocalStorageLookup) {
		const { asyncLocalStorage, contextSymbol } = client.asyncLocalStorageLookup;
		(0, _bugtrack_node_native_stacktrace.registerThread)({
			asyncLocalStorage,
			stateLookup: contextSymbol ? ["_currentContext", contextSymbol] : []
		});
	} else (0, _bugtrack_node_native_stacktrace.registerThread)();
	let enabled = true;
	const initOptions = client.getOptions();
	const pollInterval = (integrationOptions.threshold || DEFAULT_THRESHOLD_MS) / 2;
	setInterval(() => poll(enabled, initOptions), pollInterval).unref();
	return {
		start: () => {
			enabled = true;
		},
		stop: () => {
			enabled = false;
			poll(enabled, initOptions);
		}
	};
}
/**
* Starts the worker thread that will monitor the other threads.
*
* This function is only called in the main thread.
*/
async function startWorker(dsn, client, integrationOptions) {
	const contexts = await getContexts(client);
	delete contexts.app?.app_memory;
	delete contexts.device?.free_memory;
	const initOptions = client.getOptions();
	const sdkMetadata = client.getSdkMetadata() || {};
	if (sdkMetadata.sdk) sdkMetadata.sdk.integrations = initOptions.integrations.map((i) => i.name);
	const options = {
		debug: _bugtrack_core.debug.isEnabled(),
		dsn,
		tunnel: initOptions.tunnel,
		environment: initOptions.environment || "production",
		release: initOptions.release,
		dist: initOptions.dist,
		sdkMetadata,
		appRootPath: integrationOptions.appRootPath,
		threshold: integrationOptions.threshold || DEFAULT_THRESHOLD_MS,
		maxEventsPerHour: integrationOptions.maxEventsPerHour || 1,
		staticTags: integrationOptions.staticTags || {},
		contexts
	};
	const worker = new node_worker_threads.Worker(new URL("./event-loop-block-watchdog.js", require("url").pathToFileURL(__filename).href), {
		workerData: options,
		execArgv: [],
		env: {
			...process.env,
			NODE_OPTIONS: void 0
		}
	});
	process.on("exit", () => {
		worker.terminate();
	});
	worker.once("error", (err) => {
		log("watchdog worker error", err);
		worker.terminate();
	});
	worker.once("exit", (code) => {
		log("watchdog worker exit", code);
	});
	worker.unref();
}
const _eventLoopBlockIntegration = ((options = {}) => {
	let polling;
	return {
		name: INTEGRATION_NAME,
		async afterAllSetup(client) {
			const dsn = client.getDsn();
			if (!dsn) {
				log("No DSN configured, skipping starting integration");
				return;
			}
			setImmediate(async () => {
				try {
					polling = startPolling(client, options);
					if (node_worker_threads.isMainThread) await startWorker(dsn, client, options);
				} catch (err) {
					log("Failed to start integration", err);
					return;
				}
			});
		},
		start() {
			polling?.start();
		},
		stop() {
			polling?.stop();
		}
	};
});
/**
* Monitors the Node.js event loop for blocking behavior and reports blocked events to BugTrack.
*
* Uses a background worker thread to detect when the main thread is blocked for longer than
* the configured threshold (default: 1 second).
*
* When instrumenting via the `--import` flag, this integration will
* automatically monitor all worker threads as well.
*
* ```js
* // instrument.mjs
* import * as BugTrack from '@bugtrack/node';
* import { eventLoopBlockIntegration } from '@bugtrack/node-native';
*
* BugTrack.init({
*   dsn: '__YOUR_DSN__',
*   integrations: [
*     eventLoopBlockIntegration({
*       threshold: 500, // Report blocks longer than 500ms
*     }),
*   ],
* });
* ```
*
* Start your application with:
* ```bash
* node --import instrument.mjs app.mjs
* ```
*/
const eventLoopBlockIntegration = (0, _bugtrack_core.defineIntegration)(_eventLoopBlockIntegration);
/**
* Disables Event Loop Block detection for the current thread for the duration
* of the callback.
*
* This utility function allows you to disable block detection during operations that
* are expected to block the event loop, such as intensive computational tasks or
* synchronous I/O operations.
*/
function disableBlockDetectionForCallback(callback) {
	const integration = (0, _bugtrack_core.getClient)()?.getIntegrationByName(INTEGRATION_NAME);
	if (!integration) return callback();
	integration.stop();
	try {
		const result = callback();
		if ((0, node_util_types.isPromise)(result)) return result.finally(() => integration.start());
		integration.start();
		return result;
	} catch (error) {
		integration.start();
		throw error;
	}
}
/**
* Pauses the block detection integration.
*
* This function pauses event loop block detection for the current thread.
*/
function pauseEventLoopBlockDetection() {
	const integration = (0, _bugtrack_core.getClient)()?.getIntegrationByName(INTEGRATION_NAME);
	if (!integration) return;
	integration.stop();
}
/**
* Restarts the block detection integration.
*
* This function restarts event loop block detection for the current thread.
*/
function restartEventLoopBlockDetection() {
	const integration = (0, _bugtrack_core.getClient)()?.getIntegrationByName(INTEGRATION_NAME);
	if (!integration) return;
	integration.start();
}
exports.disableBlockDetectionForCallback = disableBlockDetectionForCallback;
exports.eventLoopBlockIntegration = eventLoopBlockIntegration;
exports.pauseEventLoopBlockDetection = pauseEventLoopBlockDetection;
exports.restartEventLoopBlockDetection = restartEventLoopBlockDetection;

//# sourceMappingURL=event-loop-block-integration.js.map