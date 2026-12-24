import { bugtrackBeforeResponseMiddleware } from '@bugtrack/solidstart';
import { createMiddleware } from '@solidjs/start/middleware';

export default createMiddleware({
  onBeforeResponse: [bugtrackBeforeResponseMiddleware()],
});
