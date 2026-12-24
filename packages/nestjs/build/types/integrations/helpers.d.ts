import type { Span } from '@bugtrack/core';
import type { CatchTarget, InjectableTarget, NextFunction } from './types';
/** A function of unknown signature, matching the methods/handlers we wrap. */
export type AnyFn = (this: unknown, ...args: unknown[]) => unknown;
/** Whether `fn` has already been wrapped by this integration. */
export declare function isWrapped(fn: AnyFn): boolean;
/** Mark `fn` as wrapped (see {@link isWrapped}). */
export declare function markWrapped(fn: AnyFn): void;
/** The options `@Cron()` stored as metadata on `fn`, if any. */
export declare function getCronOptions(fn: object): object | undefined;
/**
 * Marks a method that `@BugTrackCron()` monitors, and the options of its `@Cron()` if it already has one, so
 * `@Cron()` monitoring skips it. Decorators between it and a `@Cron()` above copy the metadata outward.
 */
export declare function markBugTrackCronMethod(fn: object): void;
/** Whether `fn` or its `@Cron()` options are marked by {@link markBugTrackCronMethod}. */
export declare function isBugTrackCronMethod(fn: object): boolean;
/** Remembers the `@nestjs/schedule` version whose `@Cron()` stored the options on `method`. */
export declare function setNestScheduleVersion(method: unknown, version: string | undefined): void;
/** The `@nestjs/schedule` version that stored these `@Cron()` options, if the SDK saw the decorator run. */
export declare function getNestScheduleVersion(cronOptions: object): string | undefined;
/**
 * Carry over what decorators left on `from` to the function that replaces it: reflect-metadata and own
 * properties, including symbol keys.
 */
export declare function copyDecoratorState(from: object, to: object): void;
/**
 * Mark a target class as patched (for the given pass) so it's instrumented
 * only once, and to stay idempotent across repeated subscriptions/decoration.
 *
 * NOTE: Due to inheritance, we cannot read target directly otherwise we can receive the value from the parent.
 */
export declare function isTargetPatched(target: object, flag: 'bugtrackPatchedInjectable' | 'bugtrackPatchedCatch'): boolean;
/** Origin for the app-creation / request-context / request-handler HTTP spans. */
export declare const HTTP_ORIGIN = "auto.http.nestjs";
/**
 * Returns span options for nest middleware spans.
 * name = provided name or class name.
 */
export declare function getMiddlewareSpanOptions(target: InjectableTarget | CatchTarget | {
    name?: string;
}, name?: string | undefined, componentType?: string | undefined): {
    name: string;
    attributes: Record<string, string>;
};
/**
 * Returns span options for nest event spans.
 */
export declare function getEventSpanOptions(event: string): {
    name: string;
    attributes: Record<string, string>;
    forceTransaction: boolean;
};
/**
 * Returns span options for nest bullmq process spans. `queueName` is undefined when the `@Processor`
 * decorator has no queue name.
 */
export declare function getBullMQProcessSpanOptions(queueName: string | undefined): {
    name: string;
    attributes: Record<string, string | undefined>;
};
/**
 * Proxies the next() call in a nestjs middleware to end the span when called
 */
export declare function getNextProxy(next: NextFunction, span: Span, prevSpan: undefined | Span): NextFunction;
//# sourceMappingURL=helpers.d.ts.map