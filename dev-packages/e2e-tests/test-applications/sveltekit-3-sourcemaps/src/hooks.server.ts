import * as BugTrack from '@bugtrack/sveltekit';

export const handleError = BugTrack.handleErrorWithBugTrack();

export const handle = BugTrack.bugtrackHandle();
