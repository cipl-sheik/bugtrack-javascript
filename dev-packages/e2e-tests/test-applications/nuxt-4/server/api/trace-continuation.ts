import * as BugTrack from '@bugtrack/nuxt';
import { defineEventHandler } from '#imports';

export default defineEventHandler(() => {
  BugTrack.captureMessage('trace continuation');
  return { ok: true };
});
