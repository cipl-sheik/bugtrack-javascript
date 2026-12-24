import {
  handleErrorWithBugTrack,
  initCloudflareBugTrackHandle,
  bugtrackHandle,
  serveTunnelIntegration,
} from '@bugtrack/sveltekit';
import type { Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';

const blockPosts: Handle = ({ event, resolve }) =>
  event.request.method === 'POST' ? new Response('blocked by user auth', { status: 401 }) : resolve(event);

export const handle = sequence(
  initCloudflareBugTrackHandle({
    dsn: 'http://public@localhost:3031/1337',
    integrations: [serveTunnelIntegration()],
    tracesSampleRate: 1,
  }),
  bugtrackHandle(),
  blockPosts,
);

export const handleError = handleErrorWithBugTrack();
