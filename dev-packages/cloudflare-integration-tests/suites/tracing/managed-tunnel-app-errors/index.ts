import { getTunnelPath } from '@bugtrack/core';
import { serveTunnelIntegration } from '@bugtrack/core/server';
import { wrapRequestHandler } from '@bugtrack/cloudflare/request';

interface Env {
  BUGTRACK_DSN: string;
}

export default {
  async fetch(request, env, ctx) {
    return wrapRequestHandler(
      {
        options: {
          dsn: env.BUGTRACK_DSN,
          // The app answers the tunnel requests itself.
          integrations: [serveTunnelIntegration({ intercept: false })],
        },
        request,
        context: ctx,
      },
      () => {
        if (new URL(request.url).pathname === '/tunnel-path') {
          return new Response(getTunnelPath(env.BUGTRACK_DSN));
        }

        throw new Error('The app failed to answer a tunnel request');
      },
    );
  },
} satisfies ExportedHandler<Env>;
