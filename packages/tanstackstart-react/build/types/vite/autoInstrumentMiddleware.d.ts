import { type AutoInstrumentOption } from '@bugtrack/bundler-plugins/core';
import type { ReactComponentAnnotationOptions } from '@bugtrack/core';
import type { Plugin } from 'vite';
type TransformPluginOptions = {
    autoInstrument?: AutoInstrumentOption<{
        middleware: boolean;
    }>;
    autoInstrumentMiddleware?: boolean;
    debug?: boolean;
    reactComponentAnnotation?: ReactComponentAnnotationOptions;
};
type WrapResult = {
    code: string;
    didWrap: boolean;
    skipped: string[];
};
/**
 * Wraps global middleware arrays (requestMiddleware, functionMiddleware) in createStart() files.
 */
export declare function wrapGlobalMiddleware(code: string, id: string, debug: boolean): WrapResult;
/**
 * Wraps route middleware arrays in createFileRoute() files.
 */
export declare function wrapRouteMiddleware(code: string, id: string, debug: boolean): WrapResult;
/**
 * Wraps middleware arrays in createServerFn().middleware([...]) calls.
 */
export declare function wrapServerFnMiddleware(code: string, id: string, debug: boolean): WrapResult;
/**
 * The transform plugin of the SDK. All rules run on a module in one pass:
 *
 * - `requestMiddleware` and `functionMiddleware` arrays in `createStart()`
 * - `middleware` arrays in `createFileRoute()` route definitions
 * - `middleware` arrays in `createServerFn().middleware()` calls
 * - React component annotation
 *
 * Returns `undefined` when no option turns a rule on.
 */
export declare function makeTransformPlugin(options?: TransformPluginOptions): Plugin | undefined;
export {};
//# sourceMappingURL=autoInstrumentMiddleware.d.ts.map