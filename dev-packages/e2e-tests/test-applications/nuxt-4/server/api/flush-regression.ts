import { defineEventHandler } from '#imports';
import * as BugTrack from '@bugtrack/nuxt';

export default defineEventHandler(() => {
  // Seed a pending client-report outcome without sending an event, so the test can observe whether the
  // SDK wrongly flushes (and ships) it per HTTP response instead of aggregating it.
  BugTrack.getClient()?.recordDroppedEvent('before_send', 'error');
  return { seeded: true };
});
