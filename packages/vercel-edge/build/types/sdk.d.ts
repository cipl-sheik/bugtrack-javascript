import type { Client, Integration } from '@bugtrack/core';
import { VercelEdgeClient } from './client';
import type { VercelEdgeOptions } from './types';
/** Get the default integrations for the Vercel Edge SDK. */
export declare function getDefaultIntegrations(): Integration[];
/** Inits the BugTrack NextJS SDK on the Edge Runtime. */
export declare function init(userOptions?: VercelEdgeOptions): Client;
export declare function setupOtel(client: VercelEdgeClient): void;
/**
 * Returns a release dynamically from environment variables.
 */
export declare function getBugTrackRelease(fallback?: string): string | undefined;
//# sourceMappingURL=sdk.d.ts.map