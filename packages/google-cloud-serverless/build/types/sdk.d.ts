import type { Integration, Options } from '@bugtrack/core';
import type { NodeClient, NodeOptions } from '@bugtrack/node';
/** Get the default integrations for the GCP SDK. */
export declare function getDefaultIntegrations(_options: Options): Integration[];
/**
 * @see {@link BugTrack.init}
 */
export declare function init(options?: NodeOptions): NodeClient | undefined;
//# sourceMappingURL=sdk.d.ts.map