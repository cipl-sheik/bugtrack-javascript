import * as BugTrack from '@bugtrack/react-router';

export function loader() {
  BugTrack.logger.info('react-router server log', { route: 'logs' });
  return Response.json({ logged: true });
}
