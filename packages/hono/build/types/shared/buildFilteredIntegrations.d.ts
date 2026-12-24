import type { Integration } from '@bugtrack/core';
/**
 * Builds an `integrations` callback that removes the default Hono integration
 * to prevent double instrumentation.
 */
export declare function buildFilteredIntegrations(userIntegrations: Integration[] | ((defaults: Integration[]) => Integration[]) | undefined, filterUserIntegrations: boolean): (defaults: Integration[]) => Integration[];
//# sourceMappingURL=buildFilteredIntegrations.d.ts.map