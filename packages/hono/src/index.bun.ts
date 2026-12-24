import { earlyPatchHono } from '@bugtrack/server-utils';
import { Hono } from 'hono';

earlyPatchHono(Hono);

export { bugtrack } from './bun/middleware';

export * from '@bugtrack/bun';

export { init } from './bun/sdk';
