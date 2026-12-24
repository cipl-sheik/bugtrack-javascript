'use client';

import * as BugTrack from '@bugtrack/nextjs';

function throwFirstPartyError(): void {
  throw new Error('first-party-error');
}

export default function Page() {
  return (
    <>
      <button
        id="first-party-error-btn"
        onClick={() => {
          try {
            throwFirstPartyError();
          } catch (e) {
            BugTrack.captureException(e);
          }
        }}
      >
        Throw First Party Error
      </button>
      <button
        id="dependency-error-btn"
        onClick={async () => {
          const { createDependencyError } = await import('bugtrack-metadata-test-dependency');
          BugTrack.captureException(createDependencyError());
        }}
      >
        Capture Dependency Error
      </button>
      <button
        id="dependency-only-error-btn"
        onClick={async () => {
          const { createAsyncDependencyError } = await import('bugtrack-metadata-test-dependency');
          BugTrack.captureException(await createAsyncDependencyError());
        }}
      >
        Capture Dependency-Only Error
      </button>
    </>
  );
}
