import * as BugTrack from '@bugtrack/astro';

BugTrack.init({
  traceLifecycle: import.meta.env.PUBLIC_E2E_TEST_TRACE_LIFECYCLE === 'static' ? 'static' : undefined,
  dsn: import.meta.env.PUBLIC_E2E_TEST_DSN,
  environment: 'qa',
  tracesSampleRate: 1.0,
  tunnel: 'http://localhost:3031/', // proxy server
  integrations: [
    BugTrack.browserTracingIntegration({
      beforeStartSpan: opts => {
        if (opts.name.startsWith('/blog/')) {
          return {
            ...opts,
            name: window.location.pathname,
          };
        }
        return opts;
      },
    }),
  ],
  debug: true,
});
