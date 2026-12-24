import * as BugTrack from '@bugtrack/node';
import { eventLoopBlockIntegration } from '@bugtrack/node-native';
import { longWork } from './long-work.js';

global._bugtrackDebugIds = { [new Error().stack]: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaa' };

setTimeout(() => {
  process.exit();
}, 12000);

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  release: '1.0',
  integrations: [eventLoopBlockIntegration()],
});

// BugTrack.addBreadcrumb() writes to the isolation scope which is only captured via
// AsyncLocalStorage, so we add to the current scope to test the poll state route
BugTrack.getCurrentScope().addBreadcrumb({
  category: 'test',
  message: 'blocking event loop soon',
  level: 'info',
});

setTimeout(() => {
  longWork();
}, 2000);

// Ensure we only send one event even with multiple blocking events
setTimeout(() => {
  longWork();
}, 5000);
