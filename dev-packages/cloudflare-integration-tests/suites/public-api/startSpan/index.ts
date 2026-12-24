import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 1.0,
    release: '1.0.0',
  }),
  {
    async fetch(_request, _env, _ctx) {
      BugTrack.startSpan({ name: 'test-span', op: 'test' }, segmentSpan => {
        BugTrack.startSpan({ name: 'test-child-span', op: 'test-child' }, () => {
          // noop
        });

        const inactiveSpan = BugTrack.startInactiveSpan({ name: 'test-inactive-span' });
        inactiveSpan.addLink({
          context: segmentSpan.spanContext(),
          attributes: { 'bugtrack.link.type': 'some_relation' },
        });
        inactiveSpan.end();

        BugTrack.startSpanManual({ name: 'test-manual-span' }, span => {
          span.end();
        });
      });

      return new Response('OK');
    },
  },
);
