import { earlyPatchHono } from '@bugtrack/server-utils/no-diagnostic-channels';
import { Hono } from 'hono';

earlyPatchHono(Hono);

export { bugtrack } from './cloudflare/middleware';

export * from '@bugtrack/cloudflare';
