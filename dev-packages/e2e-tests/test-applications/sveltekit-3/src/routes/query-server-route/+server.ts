import { wrapServerRouteWithBugTrack } from '@bugtrack/sveltekit';

// SvelteKit supports `QUERY` in `+server` files since 3.0
export const QUERY = wrapServerRouteWithBugTrack(async ({ request }) => {
  const { term } = await request.json();

  return new Response(JSON.stringify({ term, results: ['alice', 'bob'] }), {
    headers: { 'content-type': 'application/json' },
  });
});
