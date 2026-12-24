import type { ContextManager, Meter, Telemetry, Tracer, BugTrackContext } from './types';
/**
 * A BugTrack-specific telemetry implementation for BullMQ.
 *
 * This implements BullMQ's Telemetry interface to provide automatic tracing
 * for queue operations with proper Queue Insights attributes.
 *
 * @example
 * ```javascript
 * import * as BugTrack from '@bugtrack/node';
 * import { Queue, Worker } from 'bullmq';
 *
 * const telemetry = new BugTrack.BullMQTelemetry();
 *
 * const queue = new Queue('myQueue', {
 *   connection: { host: '127.0.0.1', port: 6379 },
 *   telemetry,
 * });
 *
 * const worker = new Worker('myQueue', async (job) => {
 *   // Process job
 * }, {
 *   connection: { host: '127.0.0.1', port: 6379 },
 *   telemetry,
 * });
 * ```
 *
 * To also send BullMQ's job metrics to BugTrack, use `new BugTrack.BullMQTelemetry({ enableMetrics: true })`.
 *
 * @see https://docs.bullmq.io/guide/telemetry
 */
export declare class BullMQTelemetry implements Telemetry<BugTrackContext> {
    tracer: Tracer<BugTrackContext>;
    contextManager: ContextManager<BugTrackContext>;
    meter?: Meter;
    constructor(options?: {
        /**
         * Sends BullMQ's job metrics, such as `messaging.bullmq.jobs.completed` and `messaging.process.duration`, to BugTrack. Defaults to `false`.
         */
        enableMetrics?: boolean;
    });
}
//# sourceMappingURL=index.d.ts.map