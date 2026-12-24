import type { EventEmitter } from 'events';
export interface GrpcFunction extends CallableFunction {
    (...args: unknown[]): EventEmitter;
}
export interface GrpcFunctionObject extends GrpcFunction {
    requestStream: boolean;
    responseStream: boolean;
    originalName: string;
}
export interface Stub {
    [key: string]: GrpcFunctionObject;
}
/**
 * Adds tracing for requests to Google Cloud services made with gRPC-based Google Cloud client libraries.
 */
export declare const googleCloudGrpcIntegration: (options?: {
    optional?: boolean;
} | undefined) => import("@bugtrack/core").Integration & {
    name: "GoogleCloudGrpc";
};
/** Patches the function in grpc stub to enable tracing */
export declare function fillGrpcFunction(stub: Stub, serviceIdentifier: string, methodName: string): void;
//# sourceMappingURL=google-cloud-grpc.d.ts.map