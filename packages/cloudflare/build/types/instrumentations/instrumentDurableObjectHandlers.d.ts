import type { DurableObject } from 'cloudflare:workers';
import type { CloudflareOptions } from '../client';
/**
 * The instrumented context of the Durable Object being wrapped.
 *
 * Kept as `any` for the same reason as in `durableobject.ts`: a concrete `DurableObjectState` here
 * makes `tsc` relate its `SqlStorage` graph against the parameter union of `wrapMethodWithBugTrack`,
 * which hangs the type build.
 */
type InstrumentedDurableObjectContext = any;
/**
 * Instruments the built-in Durable Object handler methods on a constructed instance.
 *
 * These are the methods that are available on a Durable Object
 * ref: https://developers.cloudflare.com/durable-objects/api/base/
 * - obj.alarm
 * - obj.fetch
 * - obj.webSocketError
 * - obj.webSocketClose
 * - obj.webSocketMessage
 *
 * Any other public methods on the Durable Object instance are RPC calls.
 *
 * @internal
 */
export declare function instrumentDurableObjectHandlers<E, T extends DurableObject<E>>(obj: T, options: CloudflareOptions, context: InstrumentedDurableObjectContext): void;
export {};
//# sourceMappingURL=instrumentDurableObjectHandlers.d.ts.map