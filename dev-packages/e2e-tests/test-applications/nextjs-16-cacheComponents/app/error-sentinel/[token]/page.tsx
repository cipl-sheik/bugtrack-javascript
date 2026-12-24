import * as BugTrack from '@bugtrack/nextjs';

// Captures an error tagged with a caller-supplied unique token. Tests use this as a drain marker: the
// token guarantees a cache miss, so the capture always happens on request, and its arrival proves the
// event pipeline has drained past every earlier request.
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  BugTrack.captureException(new Error(`error-sentinel-${token}`));

  return <p id="sentinel">{token}</p>;
}
