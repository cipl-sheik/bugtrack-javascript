import * as BugTrack from '@bugtrack/react-router';

export async function loader() {
  await BugTrack.flush(2000);
  return new Response(null, { status: 204 });
}
