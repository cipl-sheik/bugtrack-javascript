Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let node_worker_threads = require("node:worker_threads");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_node = require("@bugtrack/node");
let _bugtrack_node_native_stacktrace = require("@bugtrack/node-native-stacktrace");
require("./common.js");
// src/event-loop-block-watchdog.ts
const { threshold, appRootPath, contexts, debug, dist, dsn, environment, maxEventsPerHour, release, sdkMetadata, staticTags: tags, tunnel } = node_worker_threads.workerData;
const pollInterval = threshold / 2;
const triggeredThreads = /* @__PURE__ */ new Set();
function log(...msg) {
	if (debug) console.log("[BugTrack Event Loop Blocked Watchdog]", ...msg);
}
function createRateLimiter(maxEventsPerHour) {
	let currentHour = 0;
	let currentCount = 0;
	return function isRateLimited() {
		const hour = (/* @__PURE__ */ new Date()).getHours();
		if (hour !== currentHour) {
			currentHour = hour;
			currentCount = 0;
		}
		if (currentCount >= maxEventsPerHour) {
			if (currentCount === maxEventsPerHour) {
				currentCount += 1;
				log(`Rate limit reached: ${currentCount} events in this hour`);
			}
			return true;
		}
		currentCount += 1;
		return false;
	};
}
const url = (0, _bugtrack_core.getEnvelopeEndpointWithUrlEncodedAuth)(dsn, tunnel, sdkMetadata.sdk);
const transport = (0, _bugtrack_node.makeNodeTransport)({
	url,
	performanceUrl: (0, _bugtrack_core.getPerformanceEndpoint)(dsn),
	headers: (0, _bugtrack_core.bugTrackAuthHeaders)(dsn.publicKey),
	recordDroppedEvent: () => {}
});
const isRateLimited = createRateLimiter(maxEventsPerHour);
async function sendAbnormalSession(serializedSession) {
	if (!serializedSession) return;
	log("Sending abnormal session");
	const session = (0, _bugtrack_core.makeSession)(serializedSession);
	(0, _bugtrack_core.updateSession)(session, {
		status: "abnormal",
		abnormal_mechanism: "anr_foreground",
		release,
		environment
	});
	const envelope = (0, _bugtrack_core.createSessionEnvelope)(session, dsn, sdkMetadata, tunnel);
	log(JSON.stringify(envelope));
	await transport.send(envelope);
}
log("Started");
function prepareStackFrames(stackFrames) {
	if (!stackFrames) return;
	const strippedFrames = (0, _bugtrack_core.stripBugTrackFramesAndReverse)(stackFrames);
	for (const frame of strippedFrames) {
		if (!frame.filename) continue;
		frame.in_app = (0, _bugtrack_core_server.filenameIsInApp)(frame.filename);
		if (appRootPath) frame.filename = (0, _bugtrack_core.normalizeUrlToBase)(frame.filename, appRootPath);
		else frame.filename = (0, _bugtrack_core.normalizeStackTracePath)(frame.filename);
	}
	return strippedFrames;
}
function applyDebugMeta(event, debugImages) {
	if (Object.keys(debugImages).length === 0) return;
	const normalisedDebugImages = appRootPath ? {} : debugImages;
	if (appRootPath) for (const [path, debugId] of Object.entries(debugImages)) normalisedDebugImages[(0, _bugtrack_core.normalizeUrlToBase)(path, appRootPath)] = debugId;
	const filenameToDebugId = /* @__PURE__ */ new Map();
	for (const exception of event.exception?.values || []) for (const frame of exception.stacktrace?.frames || []) {
		const filename = (0, _bugtrack_core.normalizeStackTracePath)(frame.abs_path || frame.filename);
		if (filename && normalisedDebugImages[filename]) filenameToDebugId.set(filename, normalisedDebugImages[filename]);
	}
	for (const thread of event.threads?.values || []) for (const frame of thread.stacktrace?.frames || []) {
		const filename = (0, _bugtrack_core.normalizeStackTracePath)(frame.abs_path || frame.filename);
		if (filename && normalisedDebugImages[filename]) filenameToDebugId.set(filename, normalisedDebugImages[filename]);
	}
	if (filenameToDebugId.size > 0) {
		const images = [];
		for (const [code_file, debug_id] of filenameToDebugId.entries()) images.push({
			type: "sourcemap",
			code_file,
			debug_id
		});
		event.debug_meta = { images };
	}
}
function getExceptionAndThreads(crashedThreadId, threads) {
	const crashedThread = threads[crashedThreadId];
	return {
		exception: { values: [{
			type: "EventLoopBlocked",
			value: `Event Loop Blocked for at least ${threshold} ms`,
			stacktrace: { frames: prepareStackFrames(crashedThread?.frames) },
			mechanism: { type: "ANR" },
			thread_id: crashedThreadId
		}] },
		threads: { values: Object.entries(threads).map(([threadId, threadState]) => {
			const crashed = threadId === crashedThreadId;
			const thread = {
				id: threadId,
				name: threadId === "0" ? "main" : `worker-${threadId}`,
				crashed,
				current: true,
				main: threadId === "0"
			};
			if (!crashed) thread.stacktrace = { frames: prepareStackFrames(threadState.frames) };
			return thread;
		}) }
	};
}
/**
* Rehydrates a Scope from serialized ScopeData that has been passed over a JSON serialization boundary.
*
* `Scope.update()` only handles `ScopeContext` fields, so breadcrumbs have to be carried over separately.
* Attachments are deliberately not carried over since their binary data does not survive JSON serialization.
*/
function hydrateScope(data) {
	const scope = new _bugtrack_core.Scope();
	if (data) {
		scope.update(data);
		data.breadcrumbs?.forEach((breadcrumb) => scope.addBreadcrumb(breadcrumb));
	}
	return scope;
}
function applyScopeToEvent(event, scope) {
	(0, _bugtrack_core.applyScopeDataToEvent)(event, scope);
	if (!event.contexts?.trace) {
		const { traceId, parentSpanId, propagationSpanId } = scope.propagationContext;
		event.contexts = {
			trace: {
				trace_id: traceId,
				span_id: propagationSpanId || (0, _bugtrack_core.generateSpanId)(),
				parent_span_id: parentSpanId
			},
			...event.contexts
		};
	}
}
async function sendBlockEvent(crashedThreadId) {
	if (isRateLimited()) return;
	const threads = (0, _bugtrack_node_native_stacktrace.captureStackTrace)();
	const crashedThread = threads[crashedThreadId];
	if (!crashedThread) {
		log(`No thread found with ID '${crashedThreadId}'`);
		return;
	}
	try {
		await sendAbnormalSession(crashedThread.pollState?.session);
	} catch (error) {
		log(`Failed to send abnormal session for thread '${crashedThreadId}':`, error);
	}
	log("Sending event");
	const event = {
		event_id: (0, _bugtrack_core.uuid4)(),
		contexts,
		release,
		environment,
		dist,
		platform: "node",
		level: "error",
		tags,
		...getExceptionAndThreads(crashedThreadId, threads)
	};
	const scope = hydrateScope(crashedThread.pollState?.scope).getScopeData();
	if (crashedThread?.asyncState?.isolationScope) {
		const isolationScope = Object.assign(new _bugtrack_core.Scope(), crashedThread.asyncState.isolationScope).getScopeData();
		(0, _bugtrack_core.mergeScopeData)(scope, isolationScope);
	}
	applyScopeToEvent(event, scope);
	applyDebugMeta(event, Object.values(threads).reduce((acc, threadState) => {
		return {
			...acc,
			...threadState.pollState?.debugImages
		};
	}, {}));
	const envelope = (0, _bugtrack_core.createEventEnvelope)(event, dsn, sdkMetadata, tunnel);
	log(JSON.stringify(envelope));
	await transport.send(envelope);
	await transport.flush(2e3);
}
setInterval(async () => {
	for (const [threadId, time] of Object.entries((0, _bugtrack_node_native_stacktrace.getThreadsLastSeen)())) if (time > threshold) {
		if (triggeredThreads.has(threadId)) continue;
		log(`Blocked thread detected '${threadId}' last polled ${time} ms ago.`);
		triggeredThreads.add(threadId);
		try {
			await sendBlockEvent(threadId);
		} catch (error) {
			log(`Failed to send event for thread '${threadId}':`, error);
		}
	} else triggeredThreads.delete(threadId);
}, pollInterval);

//# sourceMappingURL=event-loop-block-watchdog.js.map