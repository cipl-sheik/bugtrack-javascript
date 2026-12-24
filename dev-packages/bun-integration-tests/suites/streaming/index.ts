import { sendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import * as BugTrack from '@bugtrack/bun';

BugTrack.init({ dsn: process.env.BUGTRACK_DSN, tracesSampleRate: 1 });

const server = Bun.serve({
  port: 0,
  fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === '/error') {
      throw new Error('handler failed');
    }
    const span = BugTrack.getActiveSpan();
    const body = new ReadableStream({
      async start(controller) {
        controller.enqueue(new TextEncoder().encode('data: first\n\n'));
        await Bun.sleep(50);
        if (path === '/stream-error') {
          controller.error(new Error('stream failed'));
          return;
        }
        controller.enqueue(new TextEncoder().encode(`data: recording=${span?.isRecording()}\n\n`));
        span?.setAttribute('test.stream.completed', true);
        controller.close();
      },
    });
    return new Response(body, { status: 201, headers: { 'content-type': 'text/event-stream' } });
  },
  error() {
    return new Response('failed', { status: 500 });
  },
});
sendPortToRunner(server.port!);
