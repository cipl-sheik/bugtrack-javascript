let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_debug_build = require("./debug-build.js");
const require_invocationContext = require("./utils/invocationContext.js");
// src/client.ts
const SPAN_STREAMING_INTEGRATION_NAME = "SpanStreaming";
/**
* The BugTrack Cloudflare SDK Client.
*
* @see CloudflareClientOptions for documentation on configuration options.
* @see ServerRuntimeClient for usage documentation.
*/
var CloudflareClient = class extends _bugtrack_core_server.ServerRuntimeClient {
	/**
	* Creates a new Cloudflare SDK instance.
	* @param options Configuration options for this SDK.
	*/
	constructor(options) {
		(0, _bugtrack_core.applySdkMetadata)(options, "cloudflare");
		options._metadata = options._metadata || {};
		const { flushLock, ...serverOptions } = options;
		const workerInfo = _bugtrack_core.GLOBAL_OBJ.__BUGTRACK_CLOUDFLARE_WORKER__;
		const clientOptions = {
			...serverOptions,
			platform: "javascript",
			runtime: {
				name: "cloudflare",
				version: workerInfo?.compatibilityDate
			},
			serverName: serverOptions.serverName ?? workerInfo?.name,
			_flushInterval: 0
		};
		if ((typeof __BUGTRACK_TRACING__ === "undefined" || __BUGTRACK_TRACING__) && clientOptions.traceLifecycle !== "static" && !clientOptions.integrations.some((i) => i.name === SPAN_STREAMING_INTEGRATION_NAME)) clientOptions.integrations.push((0, _bugtrack_core.spanStreamingIntegration)({ flushOnSegmentEnd: false }));
		super(clientOptions);
		this._pendingSpans = /* @__PURE__ */ new Set();
		this._spanCompletionPromise = null;
		this._resolveSpanCompletion = null;
		this._unsubscribeSpanStart = null;
		this._unsubscribeSpanEnd = null;
		this._inBoundaryFlush = false;
		this._envelopeDuringBoundaryFlush = false;
		this._pendingEagerDrains = /* @__PURE__ */ new Map();
		this._flushLock = flushLock;
		this.isCachedClient = options.cacheClient === true;
		if (!this.isCachedClient) {
			this._unsubscribeSpanStart = this.on("spanStart", (span) => {
				const spanId = span.spanContext().spanId;
				require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[CloudflareClient] Span started:", spanId);
				if (!(0, _bugtrack_core.spanIsSampled)(span)) return;
				this._pendingSpans.add(spanId);
				if (!this._spanCompletionPromise) this._spanCompletionPromise = new Promise((resolve) => {
					this._resolveSpanCompletion = resolve;
				});
			});
			this._unsubscribeSpanEnd = this.on("spanEnd", (span) => {
				const spanId = span.spanContext().spanId;
				require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[CloudflareClient] Span ended:", spanId);
				this._pendingSpans.delete(spanId);
				if (this._pendingSpans.size === 0 && this._resolveSpanCompletion) {
					require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[CloudflareClient] All spans completed, preparing to flush");
					this._resolveSpanCompletion();
					this._resetSpanCompletionPromise();
				}
			});
		}
	}
	/**
	* Flushes pending operations and ensures all data is processed.
	*
	* Each phase waits at most `timeout`: the flush lock of a per-invocation client, pending spans, event
	* processing and the transport drain. So a flush can take a small multiple of `timeout`, which stays well
	* below Cloudflare's 30 second `waitUntil` limit for the timeouts the SDK uses. Sends still pending when
	* the drain times out are aborted.
	*
	* @param {number} [timeout] - Maximum time in milliseconds for each phase of the flush.
	* @return {Promise<boolean>} A promise that resolves to a boolean indicating whether the flush operation was successful.
	*/
	async flush(timeout) {
		if (this._flushLock) {
			let timer;
			await Promise.race([this._flushLock.finalize(), ...timeout ? [new Promise((resolve) => timer = setTimeout(resolve, timeout))] : []]);
			clearTimeout(timer);
		}
		if (this._pendingSpans.size > 0 && this._spanCompletionPromise) {
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[CloudflareClient] Waiting for", this._pendingSpans.size, "pending spans to complete...");
			const timeoutMs = timeout ?? 5e3;
			await Promise.race([this._spanCompletionPromise, new Promise((resolve) => setTimeout(() => {
				require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[CloudflareClient] Span completion timeout after", timeoutMs, "ms, flushing anyway");
				resolve(void 0);
			}, timeoutMs))]);
		}
		this._inBoundaryFlush = true;
		let flushed;
		try {
			flushed = await super.flush(timeout);
		} finally {
			this._inBoundaryFlush = false;
		}
		if (this._envelopeDuringBoundaryFlush) {
			this._envelopeDuringBoundaryFlush = false;
			const transport = this.getTransport();
			if (transport) this._registerWithInvocationWaitUntil(transport.flush(timeout ?? 2e3));
		}
		const invocationState = require_invocationContext.getInvocationState();
		await Promise.all([...this._pendingEagerDrains].filter(([, owner]) => !owner || owner === invocationState).map(([drain]) => drain));
		return flushed;
	}
	/**
	* Sends the check-in at once instead of holding it for the flush at the end of the invocation.
	* An `in_progress` check-in of a run that is longer than the check-in margin would otherwise
	* reach BugTrack too late, and BugTrack would mark the run as missed.
	*/
	captureCheckIn(checkIn, monitorConfig, scope) {
		const checkInId = super.captureCheckIn(checkIn, monitorConfig, scope);
		const transport = this.getTransport();
		if (transport) this._registerWithInvocationWaitUntil(transport.flush(2e3));
		return checkInId;
	}
	/**
	* Disposes of the client and releases all resources.
	*
	* This method clears all Cloudflare-specific state in addition to the base client cleanup.
	* It unsubscribes from span lifecycle events and clears pending span tracking.
	*
	* Call this method after flushing to allow the client to be garbage collected.
	* After calling dispose(), the client should not be used anymore.
	*/
	dispose() {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[CloudflareClient] Disposing client...");
		super.dispose();
		if (this._unsubscribeSpanStart) {
			this._unsubscribeSpanStart();
			this._unsubscribeSpanStart = null;
		}
		if (this._unsubscribeSpanEnd) {
			this._unsubscribeSpanEnd();
			this._unsubscribeSpanEnd = null;
		}
		this._resetSpanCompletionPromise();
		this._flushLock = void 0;
	}
	/** @inheritDoc */
	_setupIntegrations() {
		(0, _bugtrack_core._INTERNAL_clearAiProviderSkips)();
		super._setupIntegrations();
		if (this.isCachedClient) {
			this.on("flush", () => {
				const invocationState = require_invocationContext.getInvocationState();
				if (invocationState) invocationState.flushPointReached = true;
			});
			this._setupEagerEnvelopeDelivery();
			this._setupEagerBufferDelivery();
		}
	}
	/**
	* Resets the span completion promise and resolve function.
	*/
	_resetSpanCompletionPromise() {
		this._pendingSpans.clear();
		this._spanCompletionPromise = null;
		this._resolveSpanCompletion = null;
	}
	/**
	* Drains the transport after an envelope has been accepted past the invocation's
	* flush point. The transport queues request producers until `flush()`; before the
	* flush point the boundary `flush()` drains everything, but envelopes created after
	* it (post-response `waitUntil` work, detached continuations) have no later flush to
	* ride. The drain is registered with the invocation's `waitUntil` to keep the fetch
	* alive; outside any instrumented invocation it always runs.
	*/
	_setupEagerEnvelopeDelivery() {
		this.on("afterEnvelope", () => {
			const transport = this.getTransport();
			const invocationState = require_invocationContext.getInvocationState();
			if (!transport || invocationState && !invocationState.flushPointReached) return;
			if (this._inBoundaryFlush) {
				this._envelopeDuringBoundaryFlush = true;
				return;
			}
			this._registerWithInvocationWaitUntil(transport.flush(2e3));
		});
	}
	/**
	* Turns spans, logs and metrics captured past the invocation's flush point into
	* envelopes. Before the flush point the boundary `flush()` drains their buffers; after
	* it (or outside any instrumented invocation) nothing else would: the log/metric idle
	* timer is disabled for this runtime (`_flushInterval: 0`) and the span buffer's own 5s
	* timer fires outside any invocation, where the runtime suspends the send. Each capture
	* drains only its own bucket (the ended span's trace, the log buffer, the metric
	* buffer), so a fan-out of concurrent traces stays one envelope per trace. RPC method
	* spans never reach this path: `wrapMethodWithBugTrack` runs the boundary flush after the
	* method span has ended, so only work past that (e.g. detached continuations) lands here.
	*/
	_setupEagerBufferDelivery() {
		this.on("afterSpanEnd", (span) => {
			const traceId = span.spanContext().traceId;
			this._eagerDrain(() => this.emit("flushTraceSpans", traceId));
		});
		this.on("afterCaptureLog", () => this._eagerDrain(() => (0, _bugtrack_core.flushLogsBuffer)(this)));
		this.on("afterCaptureMetric", () => this._eagerDrain(() => (0, _bugtrack_core.flushMetricsBuffer)(this)));
	}
	/**
	* Runs `drain` unless the owning invocation has not reached its flush point yet
	* (before it the boundary `flush()` delivers the buffers).
	*/
	_eagerDrain(drain) {
		const invocationState = require_invocationContext.getInvocationState();
		if (invocationState && !invocationState.flushPointReached) return;
		drain();
	}
	/**
	* Attaches a promise to the `waitUntil` of the invocation that owns the current
	* async context, so the runtime keeps the send alive after the response is returned.
	* Outside any instrumented invocation (or where the context has no `waitUntil`,
	* e.g. Astro prerendering) only the next `flush()` waits for the send.
	*/
	_registerWithInvocationWaitUntil(promise) {
		const pending = Promise.resolve(promise).then(() => void 0, () => void 0);
		const invocationState = require_invocationContext.getInvocationState();
		this._pendingEagerDrains.set(pending, invocationState);
		pending.then(() => this._pendingEagerDrains.delete(pending));
		const waitUntil = invocationState && require_invocationContext.getInvocationWaitUntil(invocationState);
		if (!waitUntil) return;
		try {
			waitUntil(pending);
		} catch {}
	}
};
exports.CloudflareClient = CloudflareClient;

//# sourceMappingURL=client.js.map