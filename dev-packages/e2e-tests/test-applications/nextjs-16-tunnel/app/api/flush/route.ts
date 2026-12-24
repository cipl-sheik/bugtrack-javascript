import * as BugTrack from '@bugtrack/nextjs';

// Sends all buffered spans of the server, so a test can wait for them.
export async function GET(): Promise<Response> {
  await BugTrack.flush();
  return new Response(null, { status: 204 });
}
