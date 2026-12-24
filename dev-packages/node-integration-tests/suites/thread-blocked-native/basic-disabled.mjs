import * as BugTrack from '@bugtrack/node';
import { disableBlockDetectionForCallback, eventLoopBlockIntegration } from '@bugtrack/node-native';
import { longWork, longWorkOther } from './long-work.js';

global._bugtrackDebugIds = { [new Error().stack]: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaa' };

setTimeout(() => {
  process.exit();
}, 15000);

BugTrack.init({
  debug: true,
  dsn: process.env.BUGTRACK_DSN,
  release: '1.0',
  integrations: [eventLoopBlockIntegration()],
});

setTimeout(() => {
  disableBlockDetectionForCallback(() => {
    // This wont be captured
    longWork();
  });

  setTimeout(() => {
    // But this will be captured
    longWorkOther();
  }, 2000);
}, 2000);
