import * as BugTrack from '@bugtrack/sveltekit';
import { setupSidecar } from '@spotlightjs/spotlight/sidecar';
import { sequence } from '@sveltejs/kit/hooks';

// not logging anything to console to avoid noise in the test output
export const handleError = BugTrack.handleErrorWithBugTrack(() => {});

export const handle = sequence(BugTrack.bugtrackHandle());

if (import.meta.env.DEV) {
  setupSidecar();
}
