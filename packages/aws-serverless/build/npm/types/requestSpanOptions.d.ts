import type { StartSpanOptions } from '@bugtrack/core';
import type { Context } from 'aws-lambda';
/**
 * Builds the options for the `function.aws` transaction started for each invocation.
 */
export declare function getRequestSpanOptions(event: unknown, context: Context, requestIsColdStart: boolean): StartSpanOptions;
//# sourceMappingURL=requestSpanOptions.d.ts.map