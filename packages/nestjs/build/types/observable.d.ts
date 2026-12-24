import type { Span } from '@bugtrack/core';
export interface Subscription {
    add(...args: any[]): void;
}
/**
 * A minimal interface for an Observable.
 */
export interface Observable<T> {
    subscribe(next?: (value: T) => void, error?: (err: any) => void, complete?: () => void): Subscription;
}
/**
 * Adds instrumentation to a js observable and attaches the span to an active
 * parent span.
 */
export declare function instrumentObservable(observable: Observable<unknown>, activeSpan: Span | undefined, onError?: (error: unknown) => void): void;
//# sourceMappingURL=observable.d.ts.map