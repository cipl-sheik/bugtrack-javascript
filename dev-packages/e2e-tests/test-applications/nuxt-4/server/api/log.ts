import * as BugTrack from '@bugtrack/nuxt';
import { defineEventHandler } from '#imports';

export default defineEventHandler(() => {
  BugTrack.logger.info('nuxt-4 server log', { 'e2e.attr': 'value' });
  return { ok: true };
});
