import * as BugTrack from '@bugtrack/nextjs';

export const GET = async () => {
  BugTrack.metrics.count('test.route.handler.count', 1, {
    attributes: {
      endpoint: '/metrics/route-handler',
      'random.attribute': 'Potatoes',
    },
  });
  BugTrack.metrics.distribution('test.route.handler.distribution', 100, {
    attributes: {
      endpoint: '/metrics/route-handler',
      'random.attribute': 'Patatas',
    },
  });
  BugTrack.metrics.gauge('test.route.handler.gauge', 200, {
    attributes: {
      endpoint: '/metrics/route-handler',
      'random.attribute': 'Patate',
    },
  });
  return Response.json({ message: 'Bueno' });
};
