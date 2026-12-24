import type { Event } from '../types/event';
/**
 * Drops an error or message event when it's the same as the previous one: same message or exception, same stack
 * trace and same fingerprint.
 */
export declare const dedupeIntegration: () => import("..").Integration & {
    name: "Dedupe";
};
/** only exported for tests. */
export declare function _shouldDropEvent(currentEvent: Event, previousEvent?: Event): boolean;
//# sourceMappingURL=dedupe.d.ts.map