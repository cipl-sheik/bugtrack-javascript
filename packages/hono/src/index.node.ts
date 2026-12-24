import { earlyPatchHono } from '@bugtrack/server-utils';
import { Hono } from 'hono';

earlyPatchHono(Hono);

export { bugtrack } from './node/middleware';

export * from '@bugtrack/node';

export { init } from './node/sdk';
