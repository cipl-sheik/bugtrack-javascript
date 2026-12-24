import * as BugTrack from '@bugtrack/node';
import { eventLoopBlockIntegration } from '@bugtrack/node-native';
import * as path from 'path';
import * as url from 'url';
import { longWork } from './long-work.js';

global._bugtrackDebugIds = { [new Error().stack]: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaa' };

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));

setTimeout(() => {
  process.exit();
}, 10000);

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  release: '1.0',
  integrations: [eventLoopBlockIntegration({ appRootPath: __dirname })],
});

setTimeout(() => {
  longWork();
}, 1000);
