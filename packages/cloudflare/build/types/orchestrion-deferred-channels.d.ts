/**
 * Emit every deferred channel event via the real channel. Called at the top of the request
 * handler, after `init()` has subscribed. Uses bare `start`/`end` publish (never `runStores`),
 * so no `bindStore` producer runs and no span is parented to this request — only the plain
 * subscribers (the instance patchers) fire. Idempotent: it drains the queue, so later requests
 * and re-entrant calls are no-ops.
 */
export declare function flushDeferredChannelEvents(): void;
//# sourceMappingURL=orchestrion-deferred-channels.d.ts.map