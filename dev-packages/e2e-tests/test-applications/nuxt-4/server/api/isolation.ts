import * as BugTrack from '@bugtrack/nuxt';
import { defineEventHandler, getQuery } from '#imports';

export default defineEventHandler(async event => {
  const tag = String(getQuery(event).tag);
  BugTrack.setTag('isolation-tag', tag);

  // Lets the concurrent requests of the test set their tags before any of them captures its event.
  await new Promise(resolve => setTimeout(resolve, 200));

  BugTrack.captureMessage(`isolation ${tag}`);
  return { tag };
});
