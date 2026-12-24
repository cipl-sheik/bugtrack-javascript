import type { Handler, StreamifyHandler } from 'aws-lambda';
export type AsyncHandler<T extends Handler> = (event: Parameters<T>[0], context: Parameters<T>[1]) => Promise<NonNullable<Parameters<Parameters<T>[2]>[1]>>;
export interface WrapperOptions {
    flushTimeout: number;
    callbackWaitsForEmptyEventLoop: boolean;
    captureTimeoutWarning: boolean;
    timeoutWarningLimit: number;
    /**
     * Capture all errors when `Promise.allSettled` is returned by the handler
     * The {@link wrapHandler} will not fail the lambda even if there are errors
     * @default false
     */
    captureAllSettledReasons: boolean;
}
export declare const AWS_HANDLER_HIGHWATERMARK_SYMBOL: unique symbol;
export declare const AWS_HANDLER_STREAMING_SYMBOL: unique symbol;
export declare const AWS_HANDLER_STREAMING_RESPONSE = "response";
export declare function isStreamingHandler(handler: Handler | StreamifyHandler): handler is StreamifyHandler;
export declare function wrapHandler<TEvent, TResult>(handler: Handler<TEvent, TResult>, wrapOptions?: Partial<WrapperOptions>): Handler<TEvent, TResult>;
export declare function wrapHandler<TEvent, TResult>(handler: StreamifyHandler<TEvent, TResult>, wrapOptions?: Partial<WrapperOptions>): StreamifyHandler<TEvent, TResult>;
//# sourceMappingURL=sdk.d.ts.map