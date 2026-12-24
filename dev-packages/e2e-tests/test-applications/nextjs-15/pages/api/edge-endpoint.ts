import * as BugTrack from '@bugtrack/nextjs';

export const config = {
  runtime: 'edge',
};

export default async function handler() {
  BugTrack.setTag('my-isolated-tag', true);

  return new Response(
    JSON.stringify({
      name: 'Jim Halpert',
    }),
    {
      status: 200,
      headers: {
        'content-type': 'application/json',
      },
    },
  );
}
