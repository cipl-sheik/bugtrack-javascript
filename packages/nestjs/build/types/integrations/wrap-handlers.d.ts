import type { AnyFn } from './helpers';
/**
 * Span-emitting / error-capturing logic for the `@Cron`/`@Interval`/
 * `@Timeout` (schedule), `@OnEvent` (event), and `@Processor` (bullmq)
 * handlers.
 *
 * @module
 */
export declare const MECHANISM_CRON = "auto.function.nestjs.cron";
export declare const MECHANISM_INTERVAL = "auto.function.nestjs.interval";
export declare const MECHANISM_TIMEOUT = "auto.function.nestjs.timeout";
export declare const MECHANISM_EVENT = "auto.event.nestjs";
export declare const MECHANISM_BULLMQ = "auto.queue.nestjs.bullmq";
interface ProcessorTarget {
    __BUGTRACK_INTERNAL__?: boolean;
    prototype?: {
        process?: AnyFn;
    };
}
/**
 * Wrap a scheduled handler (`@Cron`/`@Interval`/`@Timeout`): fork the
 * isolation scope and capture errors. NOT async. Preserve the handler's sync
 * return type, so sync and async errors are handled on separate paths.
 */
export declare function wrapScheduleHandler(handler: AnyFn, mechanismType: string): AnyFn;
/** Whether a `@Cron()` method sends check-ins when it runs, from `monitorCronJobs` or `@BugTrackCron()`. */
export declare function sendsCronCheckIns(method: unknown): boolean;
/**
 * Wrap a `@Cron` handler like {@link wrapScheduleHandler}, sending check-ins when `monitorCronJobs` is enabled.
 */
export declare function wrapCronHandler(handler: AnyFn): AnyFn;
/**
 * Wrap an @OnEvent handler: fork the isolation scope, open an `event.nestjs`
 * transaction, and capture errors (event-handler errors bypass the global filter).
 */
export declare function wrapEventHandler(handler: AnyFn, fallbackEvent: unknown): AnyFn;
/**
 * Wrap a BullMQ `process` method: fork the isolation scope, open a
 * `queue.process` transaction, and capture errors.
 */
export declare function wrapBullMQProcess(process: AnyFn, queueName: string | undefined): AnyFn;
/**
 * Replace a method decorator's `descriptor.value` with a wrapped handler (via
 * `wrapHandler`), preserving the handler name, Reflect metadata, and own
 * properties (including symbol keys) while marking it wrapped. Used by the
 * orchestrion factory subscriber.
 */
export declare function patchMethodDescriptor(target: {
    __BUGTRACK_INTERNAL__?: boolean;
} | undefined, propertyKey: string | symbol | undefined, descriptor: PropertyDescriptor | undefined, wrapHandler: (handler: AnyFn, target: unknown, propertyKey: string | symbol | undefined) => AnyFn): void;
/**
 * Extract the queue name from `@Processor('name')` or `@Processor({ name })`.
 */
export declare function extractQueueName(arg: unknown): string | undefined;
/**
 * Patch a `@Processor`-decorated class's `prototype.process` with a wrapped
 * version, preserving its name, Reflect metadata, and own properties.
 */
export declare function patchProcessorTarget(target: ProcessorTarget | undefined, queueName: string | undefined): void;
export {};
//# sourceMappingURL=wrap-handlers.d.ts.map