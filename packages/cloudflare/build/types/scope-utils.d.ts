import type { CfProperties, IncomingRequestCfProperties } from '@cloudflare/workers-types';
import type { Scope } from '@bugtrack/core';
/**
 * Set cloud resource context on scope.
 */
export declare function addCloudResourceContext(scope: Scope): void;
/**
 * Set culture context on scope
 */
export declare function addCultureContext(scope: Scope, cf: IncomingRequestCfProperties | CfProperties): void;
//# sourceMappingURL=scope-utils.d.ts.map