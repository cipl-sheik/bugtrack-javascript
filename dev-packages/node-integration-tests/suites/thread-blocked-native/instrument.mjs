import * as BugTrack from '@bugtrack/node';
import { eventLoopBlockIntegration } from '@bugtrack/node-native';

BugTrack.init({
  debug: true,
  dsn: process.env.BUGTRACK_DSN,
  release: '1.0',
  integrations: [eventLoopBlockIntegration()],
});
