import type { RedisCacheOptions } from './redis-cache';
export interface RedisIntegrationOptions extends RedisCacheOptions {
}
/**
 * Adds tracing for commands sent with Redis clients (`redis` >=2.6 <6, `ioredis` >=2), including multi/pipeline
 * batches. Set `cachePrefixes` to also record cache hits and misses. `redis` before 5.12 and `ioredis` before 5.11
 * require the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 *
 * @example
 * ```javascript
 * const BugTrack = require('@bugtrack/node');
 *
 * BugTrack.init({
 *  integrations: [BugTrack.redisIntegration()],
 * });
 * ```
 */
export declare const redisIntegration: (options?: RedisIntegrationOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Redis";
};
//# sourceMappingURL=index.d.ts.map