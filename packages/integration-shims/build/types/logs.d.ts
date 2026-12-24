import type { ParameterizedString } from '@bugtrack/core';
/**
 * This is a shim for the logger namespace.
 * It is needed in order for the CDN bundles to continue working when users add/remove logs
 * from it, without changing their config. This is necessary for the loader mechanism.
 */
declare function logShim(_message: unknown, _attributes?: unknown): void;
/**
 * This is a shim for the logger.fmt template literal function.
 * It is needed in order for the CDN bundles to continue working when users add/remove logs
 * from it, without changing their config. This is necessary for the loader mechanism.
 */
declare function fmtShim(_strings: TemplateStringsArray, ..._values: unknown[]): ParameterizedString;
export declare const loggerShim: {
    trace: typeof logShim;
    debug: typeof logShim;
    info: typeof logShim;
    warn: typeof logShim;
    error: typeof logShim;
    fatal: typeof logShim;
    fmt: typeof fmtShim;
};
/**
 * This is a shim for the consoleLoggingIntegration.
 * It is needed in order for the CDN bundles to continue working when users add/remove logs
 * from it, without changing their config. This is necessary for the loader mechanism.
 */
export declare const consoleLoggingIntegrationShim: (_options?: unknown) => import("@bugtrack/core").Integration & {
    name: string;
};
export {};
//# sourceMappingURL=logs.d.ts.map