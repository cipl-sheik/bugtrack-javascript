import { wrapRequestHandler } from '@bugtrack/cloudflare/request';

interface Env {
  BUGTRACK_DSN: string;
}

// Mirrors how Hydrogen (Remix) uses the SDK: only `wrapRequestHandler` from the
// `/request` subpath, without `nodejs_compat` compatibility flags.
// The subpath must stay free of Node.js-only modules.
export default {
  async fetch(request, env, ctx) {
    return wrapRequestHandler(
      {
        options: {
          dsn: env.BUGTRACK_DSN,
          traceLifecycle: 'static',
          tracesSampleRate: 1,
        },
        request,
        context: ctx,
      },
      () => new Response('ok'),
    );
  },
} satisfies ExportedHandler<Env>;
