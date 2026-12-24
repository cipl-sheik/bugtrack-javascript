import * as BugTrack from '@bugtrack/nextjs';

export const config = { runtime: 'edge' };

export default () => {
  BugTrack.setTag('my-isolated-tag', true);
  throw new Error('Edge Route Error');
};
