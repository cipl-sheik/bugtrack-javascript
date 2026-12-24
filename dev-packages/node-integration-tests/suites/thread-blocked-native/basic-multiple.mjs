import * as BugTrack from '@bugtrack/node';
import { eventLoopBlockIntegration } from '@bugtrack/node-native';
import { longWork } from './long-work.js';

global._bugtrackDebugIds = { [new Error().stack]: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaa' };

setTimeout(() => {
  process.exit();
}, 10000);

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  release: '1.0',
  integrations: [eventLoopBlockIntegration({ maxEventsPerHour: 2 })],
});

setTimeout(() => {
  longWork();
}, 1000);

setTimeout(() => {
  longWork();
}, 4000);
