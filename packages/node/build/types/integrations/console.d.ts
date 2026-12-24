import type { ConsoleLevel } from '@bugtrack/core';
interface ConsoleIntegrationOptions {
    levels: ConsoleLevel[];
    /**
     * Filter out console messages that match the given strings or regular expressions.
     * These will neither be passed to the handler, and they will also not be logged to the user, unless they have debug enabled.
     */
    filter?: (string | RegExp)[];
}
/**
 * Captures calls to the `console` API as breadcrumbs, also in AWS Lambda.
 */
export declare const consoleIntegration: (options?: Partial<ConsoleIntegrationOptions> | undefined) => import("@bugtrack/core").Integration & {
    name: "Console";
};
export {};
//# sourceMappingURL=console.d.ts.map