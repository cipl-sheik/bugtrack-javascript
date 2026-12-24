const BugTrack = require('@bugtrack/node');
const { eventLoopBlockIntegration } = require('@bugtrack/node-native');
const { longWork } = require('./long-work.js');

global._bugtrackDebugIds = { [new Error().stack]: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaa' };

setTimeout(() => {
  process.exit();
}, 10000);

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  release: '1.0',
  integrations: [eventLoopBlockIntegration()],
});

setTimeout(() => {
  longWork();
}, 2000);

// Ensure we only send one event even with multiple blocking events
setTimeout(() => {
  longWork();
}, 5000);
