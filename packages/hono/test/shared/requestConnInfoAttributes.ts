import * as BugTrackCore from '@bugtrack/core';
import { Hono, type MiddlewareHandler } from 'hono';
import { vi } from 'vitest';

/** Sends a request through `middleware` in a root span, with `userInfo` on, and returns the span attributes. */
export async function requestConnInfoAttributes(
  middleware: MiddlewareHandler,
  { env, headers }: { env?: unknown; headers?: Record<string, string> },
): Promise<Record<string, unknown>> {
  const app = new Hono();
  app.use(middleware);
  app.get('/', c => c.text('ok'));

  const fakeClient = { getDataCollectionOptions: () => ({ userInfo: true }) };
  const getClientSpy = vi.spyOn(BugTrackCore, 'getClient').mockReturnValue(fakeClient as unknown as BugTrackCore.Client);
  const rootSpan = new BugTrackCore.BugTrackSpan({ name: 'GET /' });

  try {
    await BugTrackCore.withActiveSpan(rootSpan, () => app.request('/', { headers }, env));
  } finally {
    getClientSpy.mockRestore();
  }

  return BugTrackCore.spanToJSON(rootSpan).attributes ?? {};
}
