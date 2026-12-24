import type { AsyncContextStack } from './asyncContext/stackStrategy';
import type { AsyncContextStrategy } from './asyncContext/types';
import type { Client } from './client';
import type { Scope } from './scope';
import type { SegmentSpanCaptureStrategy } from './tracing/segmentSpanCaptureStrategy';
import type { SerializedLog } from './types/log';
import type { SerializedMetric } from './types/metric';
import type { ScriptURLPolicy } from './types/trustedTypes';
import type { TunnelStore } from './utils/tunnelStore';
/**
 * An object that contains globally accessible properties and maintains a scope stack.
 * @hidden
 */
export interface Carrier {
    __BUGTRACK__?: VersionedCarrier;
}
type VersionedCarrier = {
    version?: string;
} & Record<Exclude<string, 'version'>, BugTrackCarrier>;
export interface BugTrackCarrier {
    acs?: AsyncContextStrategy;
    stack?: AsyncContextStack;
    globalScope?: Scope;
    defaultIsolationScope?: Scope;
    defaultCurrentScope?: Scope;
    loggerSettings?: {
        enabled: boolean;
    };
    /**
     * A map of BugTrack clients to their log buffers.
     * This is used to store logs that are sent to BugTrack.
     */
    clientToLogBufferMap?: WeakMap<Client, Array<SerializedLog>>;
    /**
     * A map of BugTrack clients to their metric buffers.
     * This is used to store metrics that are sent to BugTrack.
     */
    clientToMetricBufferMap?: WeakMap<Client, Array<SerializedMetric>>;
    /** Strategy for assembling segment spans into transactions; set by SDKs that defer capture. */
    segmentSpanCaptureStrategy?: SegmentSpanCaptureStrategy;
    /** Supplies trace context from a non-BugTrack source (e.g. OpenTelemetry); set by `openTelemetryIntegration`. */
    externalPropagationContextProvider?: () => {
        traceId: string;
        spanId: string;
    } | undefined;
    /** Overwrites TextEncoder used in `@bugtrack/core`, need for `react-native@0.73` and older */
    encodePolyfill?: (input: string) => Uint8Array;
    /** Overwrites TextDecoder used in `@bugtrack/core`, need for `react-native@0.73` and older */
    decodePolyfill?: (input: Uint8Array) => string;
    /** Only `utils/tunnelStore.ts` reads or writes it. */
    tunnelStore?: TunnelStore;
    /** Trusted Types policy of the browser SDK. Shared because a page can only create a policy name once. */
    trustedTypesPolicy?: ScriptURLPolicy;
}
/**
 * Returns the global shim registry.
 *
 * FIXME: This function is problematic, because despite always returning a valid Carrier,
 * it has an optional `__BUGTRACK__` property, which then in turn requires us to always perform an unnecessary check
 * at the call-site. We always access the carrier through this function, so we can guarantee that `__BUGTRACK__` is there.
 **/
export declare function getMainCarrier(): Carrier;
/** Will either get the existing bugtrack carrier, or create a new one. */
export declare function getBugTrackCarrier(carrier: Carrier): BugTrackCarrier;
/**
 * Returns a global singleton contained in the global `__BUGTRACK__[]` object.
 *
 * If the singleton doesn't already exist in `__BUGTRACK__`, it will be created using the given factory
 * function and added to the `__BUGTRACK__` object.
 *
 * @param name name of the global singleton on __BUGTRACK__
 * @param creator creator Factory function to create the singleton if it doesn't already exist on `__BUGTRACK__`
 * @param obj (Optional) The global object on which to look for `__BUGTRACK__`, if not `GLOBAL_OBJ`'s return value
 * @returns the singleton
 */
export declare function getGlobalSingleton<Prop extends keyof BugTrackCarrier>(name: Prop, creator: () => NonNullable<BugTrackCarrier[Prop]>, obj?: import(".").InternalGlobal): NonNullable<BugTrackCarrier[Prop]>;
export {};
//# sourceMappingURL=carrier.d.ts.map