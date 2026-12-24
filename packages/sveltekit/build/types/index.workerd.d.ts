import type { CloudflareOptions } from '@bugtrack/cloudflare';
import type { Handle } from './server-common/handleTypes';
export * from './worker';
/**
 *  Initializes BugTrack SvelteKit Cloudflare SDK
 *  This should be before the bugtrackHandle() call.
 *
 *  In the Node export, this is a stub that does nothing.
 */
export declare function initCloudflareBugTrackHandle(options: CloudflareOptions): Handle;
//# sourceMappingURL=index.workerd.d.ts.map