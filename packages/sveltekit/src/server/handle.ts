import type { CloudflareOptions } from '@bugtrack/cloudflare';
import type { Handle } from '../server-common/handleTypes';
import { init } from './sdk';

/**
 * Actual implementation in ../worker/handle.ts
 *
 * This handler initializes the BugTrack Node(!) SDK with the passed options. This is necessary to get
 * the SDK configured for cloudflare working in dev mode.
 *
 * @return version of initCLoudflareBugTrackHandle that is called via node/server entry point
 */
export function initCloudflareBugTrackHandle(options: CloudflareOptions): Handle {
  let bugtrackInitialized = false;

  return ({ event, resolve }) => {
    if (!bugtrackInitialized) {
      bugtrackInitialized = true;
      init(options);
    }

    return resolve(event);
  };
}
