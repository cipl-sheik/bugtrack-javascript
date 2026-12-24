import type { Integration } from '@bugtrack/core';
declare const REPLAY_INTEGRATION_METHODS: readonly ['start', 'stop', 'flush'];
type ReplaySpecificMethods = Record<(typeof REPLAY_INTEGRATION_METHODS)[number], () => void>;
interface ReplayIntegration extends Integration, ReplaySpecificMethods {
}
/**
 * This is a shim for the Replay integration.
 * It is needed in order for the CDN bundles to continue working when users add/remove replay
 * from it, without changing their config. This is necessary for the loader mechanism.
 */
export declare function replayIntegrationShim(_options: unknown): ReplayIntegration;
export {};
//# sourceMappingURL=Replay.d.ts.map