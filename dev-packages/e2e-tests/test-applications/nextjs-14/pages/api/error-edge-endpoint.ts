import { getDefaultIsolationScope } from '@bugtrack/core';
import * as BugTrack from '@bugtrack/nextjs';

export const config = { runtime: 'edge' };

export default () => {
  BugTrack.setTag('my-isolated-tag', true);
  BugTrack.setTag('my-global-scope-isolated-tag', getDefaultIsolationScope().getScopeData().tags['my-isolated-tag']); // We set this tag to be able to assert that the previously set tag has not leaked into the global isolation scope
  throw new Error('Edge Route Error');
};
