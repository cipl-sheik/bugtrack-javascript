import type { Integration } from '@bugtrack/core';
import type { ClientInstrumentation } from 'react-router';
import { type CreateBugTrackClientInstrumentationOptions } from './createClientInstrumentation';
/**
 * Options for the React Router tracing integration.
 */
export interface ReactRouterTracingIntegrationOptions {
    /**
     * Options for React Router's instrumentation API.
     */
    instrumentationOptions?: CreateBugTrackClientInstrumentationOptions;
    /** @deprecated `clientInstrumentation` is always built, so this flag is a no-op. Will be removed in a future major. */
    useInstrumentationAPI?: boolean;
}
/**
 * React Router tracing integration with support for the instrumentation API.
 */
export interface ReactRouterTracingIntegration extends Integration {
    /**
     * Client instrumentation to pass to `HydratedRouter`'s `instrumentations` prop.
     *
     * @deprecated Use the standalone `createBugTrackClientInstrumentation()` export instead and pass its
     * result to `HydratedRouter`'s `instrumentations` prop. This mirrors the server-side
     * `createBugTrackServerInstrumentation()` API. Will be removed in a future major.
     */
    readonly clientInstrumentation: ClientInstrumentation;
}
declare function _reactRouterTracingIntegration(options?: ReactRouterTracingIntegrationOptions): ReactRouterTracingIntegration;
/**
 * Browser tracing integration for React Router (Framework) applications.
 * This integration will create navigation spans and enhance transaction names with parameterized routes.
 */
export declare const reactRouterTracingIntegration: typeof _reactRouterTracingIntegration;
export {};
//# sourceMappingURL=tracingIntegration.d.ts.map