/**
 * Determines if the exception is an expected NestJS control flow error.
 * - HttpException have getStatus and getResponse methods: https://github.com/nestjs/nest/blob/master/packages/microservices/exceptions/rpc-exception.ts
 * - RpcException have getError and initMessage methods: https://github.com/nestjs/nest/blob/master/packages/common/exceptions/http.exception.ts
 *
 * We cannot use `instanceof HttpException` here because this file is imported
 * from the main entry point (via decorators.ts), and importing @nestjs/common at that
 * point would load it before OpenTelemetry instrumentation can patch it, breaking instrumentations.
 *
 * @returns `true` if the exception is expected and should not be reported to BugTrack, otherwise `false`.
 */
export declare function isExpectedError(exception: unknown): boolean;
/**
 * Determines if the exception is a WsException or RpcException, which have the same shape.
 * Both have `getError()` and `initMessage()` methods.
 *
 * We use duck-typing to avoid importing from `@nestjs/websockets` or `@nestjs/microservices`.
 */
export declare function isWsOrRpcException(exception: unknown): boolean;
/** Marks the `catch` method of an exception filter that reports each exception itself. */
export declare function markCatchReportsExceptions(catchMethod: object): void;
/**
 * Whether `filter` is the `BugTrackGlobalFilter` or has a `catch` method with `@BugTrackExceptionCaptured()`.
 *
 * When such a filter calls `super.catch()`, the exception is already reported. The SDK cannot see that on a thrown
 * primitive, because it can only mark objects as captured.
 */
export declare function filterReportsExceptions(filter: unknown): boolean;
/**
 * The subset of `reflect-metadata`'s `Reflect` augmentation that NestJS
 * relies on. Methods are optional because `reflect-metadata` may not be
 * loaded; guard each before use.
 */
export interface ReflectWithMetadata {
    getMetadataKeys?: (target: object) => unknown[];
    getMetadata?: (key: unknown, target: object) => unknown;
    defineMetadata?: (key: unknown, value: unknown, target: object) => void;
}
//# sourceMappingURL=helpers.d.ts.map