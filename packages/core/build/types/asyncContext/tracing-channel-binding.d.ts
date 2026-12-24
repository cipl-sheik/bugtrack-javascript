/**
 * Whether the active async context strategy exposes a tracing channel binding.
 */
export declare function hasTracingChannelBinding(): boolean;
/**
 * Execute a callback whenever the tracing channel binding is available.
 * If it is not available after retry, the callback is not executed.
 *
 * @deprecated Use `hasTracingChannelBinding()` instead. The binding is set up before integrations run,
 * so it no longer needs to be waited for.
 */
export declare function waitForTracingChannelBinding(callback: () => void, retries?: number): void;
//# sourceMappingURL=tracing-channel-binding.d.ts.map