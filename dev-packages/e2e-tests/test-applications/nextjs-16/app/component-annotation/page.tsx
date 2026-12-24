'use client';

import * as BugTrack from '@bugtrack/nextjs';

export default function ComponentAnnotationTestPage() {
  return (
    <div>
      <button
        id="annotated-btn"
        onClick={() => {
          BugTrack.captureException(new Error('component-annotation-test'));
        }}
      >
        Click Me
      </button>
    </div>
  );
}
