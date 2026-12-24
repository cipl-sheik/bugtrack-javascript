import type { Span } from '@bugtrack/core';
import { addChildSpanToSpan, GLOBAL_OBJ, BugTrackSpan, spanToJSON } from '@bugtrack/core';
import { HTTP_METHOD, HTTP_TARGET, BUGTRACK_SEGMENT_NAME_SOURCE, URL_TEMPLATE } from '@bugtrack/conventions/attributes';
import type * as VercelEdgeModule from '@bugtrack/vercel-edge';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ATTR_NEXT_SPAN_TYPE } from '../../src/common/nextSpanAttributes';

const globalWithInjectedValues = GLOBAL_OBJ as typeof GLOBAL_OBJ & {
  _bugtrackRewriteFramesDistDir: string;
  _bugtrackRouteManifest?: string;
};

// normally this is set as part of the build process, so mock it here
globalWithInjectedValues._bugtrackRewriteFramesDistDir = '.next';

let spanStartHandler: ((span: Span) => void) | undefined;

vi.mock('@bugtrack/vercel-edge', async () => {
  const actual = (await vi.importActual('@bugtrack/vercel-edge')) as typeof VercelEdgeModule;
  return {
    ...actual,
    init: vi.fn(() => ({
      on: (hook: string, cb: unknown) => {
        if (hook === 'spanStart') {
          spanStartHandler = cb as (span: Span) => void;
        }
      },
      getOptions: () => ({}),
    })),
  };
});

const { init } = await import('../../src/edge');

describe('edge spanStart handler', () => {
  beforeEach(() => {
    init({});
    globalWithInjectedValues._bugtrackRouteManifest = JSON.stringify({
      staticRoutes: [],
      dynamicRoutes: [{ path: '/users/:id', regex: '^/users/([^/]+)$', paramNames: ['id'] }],
    });
  });

  afterEach(() => {
    globalWithInjectedValues._bugtrackRouteManifest = undefined;
    vi.clearAllMocks();
  });

  it.each(['Middleware.execute', 'Next.request'])('names a %s root span after the route at its start', spanType => {
    const span = new BugTrackSpan({
      name: 'middleware GET',
      attributes: { [ATTR_NEXT_SPAN_TYPE]: spanType, [HTTP_METHOD]: 'GET', [HTTP_TARGET]: '/users/123?tab=posts' },
    });

    spanStartHandler!(span);

    expect(spanToJSON(span).name).toBe('middleware GET /users/[id]');
    expect(spanToJSON(span).attributes?.[BUGTRACK_SEGMENT_NAME_SOURCE]).toBe('route');
    expect(spanToJSON(span).attributes?.[URL_TEMPLATE]).toBe('/users/[id]');
  });

  it('does not name a middleware span that is not the root span', () => {
    const rootSpan = new BugTrackSpan({ name: 'GET', attributes: { [ATTR_NEXT_SPAN_TYPE]: 'BaseServer.handleRequest' } });
    const span = new BugTrackSpan({
      name: 'middleware GET',
      attributes: { [ATTR_NEXT_SPAN_TYPE]: 'Middleware.execute', [HTTP_METHOD]: 'GET', [HTTP_TARGET]: '/users/123' },
    });
    addChildSpanToSpan(rootSpan, span);

    spanStartHandler!(span);

    expect(spanToJSON(span).name).toBe('middleware GET');
  });
});
