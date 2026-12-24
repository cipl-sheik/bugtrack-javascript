import type { CloudflareOptions } from '@bugtrack/cloudflare';
import type { Handle } from '../server-common/handleTypes';
/**
 * Actual implementation in ../worker/handle.ts
 *
 * This handler initializes the BugTrack Node(!) SDK with the passed options. This is necessary to get
 * the SDK configured for cloudflare working in dev mode.
 *
 * @return version of initCLoudflareBugTrackHandle that is called via node/server entry point
 */
export declare function initCloudflareBugTrackHandle(options: CloudflareOptions): Handle;
//# sourceMappingURL=handle.d.ts.map