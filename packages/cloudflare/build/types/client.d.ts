import type { CheckIn, ClientOptions, MonitorConfig, Options, Scope, TracePropagationTargets } from '@bugtrack/core';
import { ServerRuntimeClient } from '@bugtrack/core/server';
import type { ExecutionContextCompat } from './executionContext';
import type { makeFlushLock } from './flush';
import type { CloudflareTransportOptions } from './transport';
/**
 * The BugTrack Cloudflare SDK Client.
 *
 * @see CloudflareClientOptions for documentation on configuration options.
 * @see ServerRuntimeClient for usage documentation.
 */
export declare class CloudflareClient extends ServerRuntimeClient {
    private readonly _flushLock;
    private _pendingSpans;
    private _spanCompletionPromise;
    private _resolveSpanCompletion;
    private _unsubscribeSpanStart;
    private _unsubscribeSpanEnd;
    private _inBoundaryFlush;
    private _envelopeDuringBoundaryFlush;
    private readonly _pendingEagerDrains;
    /**
     * Whether this client is a cached, cross-invocation client (`cacheClient`).
     * Cached clients are never disposed at an invocation boundary, so their spans/events
     * are delivered eagerly instead of waiting for a per-invocation flush.
     */
    readonly isCachedClient: boolean;
    /**
     * Creates a new Cloudflare SDK instance.
     * @param options Configuration options for this SDK.
     */
    constructor(options: CloudflareClientOptions);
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
    flush(timeout?: number): Promise<boolean>;
    /**
     * Sends the check-in at once instead of holding it for the flush at the end of the invocation.
     * An `in_progress` check-in of a run that is longer than the check-in margin would otherwise
     * reach BugTrack too late, and BugTrack would mark the run as missed.
     */
    captureCheckIn(checkIn: CheckIn, monitorConfig?: MonitorConfig, scope?: Scope): string;
    /**
     * Disposes of the client and releases all resources.
     *
     * This method clears all Cloudflare-specific state in addition to the base client cleanup.
     * It unsubscribes from span lifecycle events and clears pending span tracking.
     *
     * Call this method after flushing to allow the client to be garbage collected.
     * After calling dispose(), the client should not be used anymore.
     */
    dispose(): void;
    /** @inheritDoc */
    protected _setupIntegrations(): void;
    /**
     * Resets the span completion promise and resolve function.
     */
    private _resetSpanCompletionPromise;
    /**
     * Drains the transport after an envelope has been accepted past the invocation's
     * flush point. The transport queues request producers until `flush()`; before the
     * flush point the boundary `flush()` drains everything, but envelopes created after
     * it (post-response `waitUntil` work, detached continuations) have no later flush to
     * ride. The drain is registered with the invocation's `waitUntil` to keep the fetch
     * alive; outside any instrumented invocation it always runs.
     */
    private _setupEagerEnvelopeDelivery;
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
    private _setupEagerBufferDelivery;
    /**
     * Runs `drain` unless the owning invocation has not reached its flush point yet
     * (before it the boundary `flush()` delivers the buffers).
     */
    private _eagerDrain;
    /**
     * Attaches a promise to the `waitUntil` of the invocation that owns the current
     * async context, so the runtime keeps the send alive after the response is returned.
     * Outside any instrumented invocation (or where the context has no `waitUntil`,
     * e.g. Astro prerendering) only the next `flush()` waits for the send.
     */
    private _registerWithInvocationWaitUntil;
}
interface BaseCloudflareOptions {
    /**
     * @ignore Used internally to disable the deDupeIntegration for workflows.
     * @hidden Used internally to disable the deDupeIntegration for workflows.
     * @default true
     */
    enableDedupe?: boolean;
    /**
     * @ignore Used internally by SDKs that build `defaultIntegrations` from the Cloudflare defaults.
     * @hidden Used internally by SDKs that build `defaultIntegrations` from the Cloudflare defaults.
     *
     * Marks the `defaultIntegrations` list as an extension of the SDK defaults, so the SDK also adds
     * the integrations of instrumented modules that load after `init()`.
     * @default false
     */
    _extendsDefaultIntegrations?: boolean;
    /**
     * The Cloudflare SDK is not OpenTelemetry native. By default (`false`) it does not set up a tracer
     * provider; spans are emitted via the SDK's own instrumentation and scopes are isolated with
     * AsyncLocalStorage.
     *
     * Set this to `true` to opt into the OpenTelemetry compatibility tracer, which captures spans
     * emitted via `@opentelemetry/api`. Big caveat: it does not handle custom context, always working
     * off the current scope. This is good enough for many, but not all, integrations.
     *
     * @default false
     */
    enableOpenTelemetrySetup?: boolean;
    /**
     * The bindings on `env` that outgoing RPC calls propagate trace context to.
     *
     * Strings match a binding name exactly, regular expressions match by pattern. An empty array
     * (the default) propagates to nothing.
     *
     * RPC has no headers to carry trace context, so the SDK appends it as a trailing argument to
     * every RPC method call on a matching binding. Only a BugTrack-instrumented receiver strips that
     * argument again. Anywhere else it arrives as a real argument and changes what the method was
     * called with, so list only the bindings whose receiver you know runs BugTrack.
     *
     * Propagation over `stub.fetch()` and service binding `fetch()` uses HTTP headers and is not
     * affected by this option.
     *
     * Strings match a binding name exactly, regular expressions match by pattern. Both match
     * case-insensitively.
     *
     * When you build with the BugTrack Cloudflare Vite plugin, bindings that resolve to *this* worker
     * (its own Durable Objects, its self service bindings) are added for you, because the plugin
     * instruments those receivers itself. Whatever you list here is added on top of them.
     *
     * @default []
     * @example
     * ```ts
     * // Propagate to `env.ORDERS` and every `env.SVC_*` binding
     * export default BugTrack.withBugTrack(
     *   env => ({
     *     dsn: env.BUGTRACK_DSN,
     *     rpcTracePropagationBindings: ['ORDERS', /^SVC_/],
     *   }),
     *   handler,
     * );
     * ```
     */
    rpcTracePropagationBindings?: TracePropagationTargets;
    /**
     * The Queue producer bindings on `env` that outgoing messages propagate trace context to.
     *
     * Cloudflare Queues has no message headers, so the SDK adds the producer's `bugtrack-trace` to
     * plain-object message bodies under `__bugtrack_queue_trace__`. Arrays, binary data and other
     * non-plain values are sent unchanged. A BugTrack-instrumented consumer removes that field before
     * your queue handler runs and links its `queue.process` span to every producer in the batch.
     * Anywhere else the field arrives as part of the message body, so list only the queues whose
     * consumer you know runs BugTrack.
     *
     * The field adds about 80 bytes to each message. Cloudflare rejects messages over 128 KB, so a
     * message close to that limit can fail to send once propagation is enabled.
     *
     * Strings match a binding name exactly, regular expressions match by pattern. Both match
     * case-insensitively.
     *
     * @default []
     * @example
     * ```ts
     * // Propagate to `env.BILLING_QUEUE` and every `env.JOBS_*` binding
     * export default BugTrack.withBugTrack(
     *   env => ({
     *     dsn: env.BUGTRACK_DSN,
     *     queueTracePropagationBindings: ['BILLING_QUEUE', /^JOBS_/],
     *   }),
     *   handler,
     * );
     * ```
     */
    queueTracePropagationBindings?: TracePropagationTargets;
    /**
     * Table names that should stay instrumented even though they match a reserved prefix used by
     * Durable Object frameworks for their internal SQLite tables: `cf_` (`agents`, `partyserver`, ...)
     * and `pi_` (pi-durable in the `PiHarness` of `agents`).
     *
     * By default, `exec` queries against tables with these prefixes are treated as framework noise and
     * no `db.query` span is created for them. If one of your own tables happens to use such a prefix,
     * add it here to opt it back into instrumentation, or add `/^pi_/` to see the statements of
     * pi-durable. Entries are matched against each table name in the
     * query summary — strings must match exactly, while regular expressions give you prefix/pattern
     * matching.
     *
     * @default []
     * @example
     * ```ts
     * export default BugTrack.withBugTrack(
     *   (env) => ({
     *     dsn: env.BUGTRACK_DSN,
     *     durableObjectSqlSpanAllowlist: ['cf_my_table', /^cf_reports_/],
     *   }),
     *   handler,
     * );
     * ```
     */
    durableObjectSqlSpanAllowlist?: Array<string | RegExp>;
    /**
     * KV keys that should stay instrumented even though they match a reserved prefix used by Durable
     * Object frameworks (`agents`, `partyserver`, ...) for their internal storage entries.
     *
     * By default, KV reads/writes (`get`, `put`, `delete`, `list`) of `cf_`- or `__ps_`-prefixed keys
     * are treated as framework noise and no `durable_object_storage_*` span is created for them,
     * mirroring how `cf_`-prefixed SQL tables are handled (see {@link durableObjectSqlSpanAllowlist}).
     * If one of your own keys happens to use such a prefix, add it here to opt it back into
     * instrumentation. Strings must match exactly, while regular expressions give you prefix/pattern
     * matching.
     *
     * @default []
     * @example
     * ```ts
     * export default BugTrack.withBugTrack(
     *   (env) => ({
     *     dsn: env.BUGTRACK_DSN,
     *     durableObjectStorageSpanAllowlist: ['cf_my_key', /^cf_reports_/],
     *   }),
     *   handler,
     * );
     * ```
     */
    durableObjectStorageSpanAllowlist?: Array<string | RegExp>;
    /**
     * Sets an optional server name (device name).
     *
     * This is useful for identifying which server or instance is sending events.
     *
     * @default the `BUGTRACK_NAME` variable of `env`, else the `name` of the wrangler config when you
     * build with `bugtrackCloudflareVitePlugin`
     */
    serverName?: string;
    /**
     * If you use Spotlight by BugTrack during development, use
     * this option to forward captured BugTrack events to Spotlight.
     *
     * Either set it to true, or provide a specific Spotlight Sidecar URL.
     *
     * More details: https://spotlightjs.com/
     *
     * IMPORTANT: Only set this option to `true` while developing, not in production!
     */
    spotlight?: boolean | string;
    /**
     * Cache the client and reuse it across invocations within the same isolate.
     *
     * The SDK creates one client per isolate and reuses it for all requests/DO
     * handlers in that isolate. This avoids the per-invocation cost of
     * constructing a new client.
     *
     * Since a cached client outlives any single invocation, data captured after an
     * invocation's flush point (post-response `waitUntil` work, detached background
     * work) is delivered eagerly instead of waiting for a flush that never comes.
     *
     * The first `init()` in an isolate decides the cached client's options; later
     * `init()` calls with different options (e.g. another DSN) reuse the cached client
     * unchanged (a debug warning is logged for a DSN change). Use `cacheClient: false`
     * when options must differ per invocation.
     *
     * When disabled, a new client is created per invocation and disposed after the
     * handler completes.
     *
     * @default true
     *
     * @deprecated `cacheClient` will be removed in the next major version (v12), and the client will always be cached.
     * If you set `cacheClient: false`, please open an issue at https://github.com/bugtrack/bugtrack-javascript/issues
     * and tell us why `cacheClient: true` does not work for your use case.
     */
    cacheClient?: boolean;
    /**
     * A function that receives the response of a `fetch` handler and the request it answers, and
     * returns whether the response body is still being produced after the handler returns.
     *
     * For `true`, the SDK keeps the `http.server` span open until the body has been sent, so spans
     * created while the body streams stay inside the request. It does this by passing the body through
     * a `TransformStream`. For `false`, the SDK ends the span when the handler returns and sends the
     * response unchanged. For `undefined` or any other value, the SDK decides: Server-Sent Events,
     * NDJSON and `application/stream+json` responses, and `text/plain` and `text/x-component`
     * responses without a `Content-Length` header count as streamed. HTML does not, so return `true`
     * for pages that are rendered with streamed SSR.
     *
     * The function must be synchronous and must not read the response body. Use the status, the
     * headers and the request URL.
     *
     * @example
     * ```ts
     * // src/instrument.server.ts
     * import { defineCloudflareOptions } from '@bugtrack/cloudflare';
     *
     * export default defineCloudflareOptions(env => ({
     *   dsn: env.BUGTRACK_DSN,
     *   isStreamingResponse: response =>
     *     response.headers.get('content-type')?.startsWith('text/html') ? true : undefined,
     * }));
     * ```
     */
    isStreamingResponse?: (response: Response, request: Request) => boolean | undefined;
}
/**
 * Configuration options for the BugTrack Cloudflare SDK
 *
 * @see @bugtrack/core Options for more information.
 */
export interface CloudflareOptions extends Options<CloudflareTransportOptions>, BaseCloudflareOptions {
    ctx?: ExecutionContextCompat;
    /**
     * A URL to send this server's own envelopes to instead of the BugTrack ingest URL. To serve the managed tunnel for the
     * browser, use `serveTunnelIntegration`.
     */
    tunnel?: string;
}
/**
 * Configuration options for the BugTrack Cloudflare SDK Client class
 *
 * @see CloudflareClient for more information.
 */
export interface CloudflareClientOptions extends ClientOptions<CloudflareTransportOptions>, BaseCloudflareOptions {
    flushLock?: ReturnType<typeof makeFlushLock>;
}
export {};
//# sourceMappingURL=client.d.ts.map