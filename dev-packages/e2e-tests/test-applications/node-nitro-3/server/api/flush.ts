import { flush } from '@bugtrack/node';
import { defineHandler } from 'nitro/h3';

export default defineHandler(async () => {
  await flush();
  return { status: 'ok' };
});
