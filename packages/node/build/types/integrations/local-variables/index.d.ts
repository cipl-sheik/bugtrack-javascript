import type { Integration } from '@bugtrack/core';
import type { LocalVariablesIntegrationOptions } from './common';
/**
 * Adds the values of local variables to the stack frames of captured exceptions. Active when `includeLocalVariables:
 * true` is set.
 */
export declare const localVariablesIntegration: (options?: LocalVariablesIntegrationOptions) => Integration;
//# sourceMappingURL=index.d.ts.map