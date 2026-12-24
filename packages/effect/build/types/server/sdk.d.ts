import type { Client, Integration } from '@bugtrack/core';
import type { NodeOptions } from '@bugtrack/node';
/**
 * Only the integrations needed to enrich captured errors with source context and `cause` chains.
 * Node's auto-instrumentation defaults are left out because `Tracer` records Effect's own spans.
 */
export declare function getDefaultIntegrations(): Integration[];
/**
 * Initializes the BugTrack Effect SDK for Node.js servers.
 *
 * @param options - Configuration options for the SDK
 * @returns The initialized BugTrack client, or undefined if initialization failed
 */
export declare function init(options: NodeOptions): Client | undefined;
//# sourceMappingURL=sdk.d.ts.map