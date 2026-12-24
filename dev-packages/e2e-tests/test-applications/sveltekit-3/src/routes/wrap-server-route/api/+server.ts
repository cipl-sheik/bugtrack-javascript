import { wrapServerRouteWithBugTrack } from '@bugtrack/sveltekit';
import { error } from '@sveltejs/kit';

export const GET = wrapServerRouteWithBugTrack(async () => {
  error(500, 'error() error');
});
