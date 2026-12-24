import * as BugTrack from '@bugtrack/sveltekit';

export const load = async ({ url }) => {
  if (!url.search) {
    BugTrack.captureException(new Error('No search query provided'));
    return {
      error: 'No search query provided',
    };
  }
  return {
    message: 'hi',
  };
};
