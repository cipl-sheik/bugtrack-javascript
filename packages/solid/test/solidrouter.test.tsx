import { BUGTRACK_SEGMENT_NAME_SOURCE, BUGTRACK_OP, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { spanToJSON } from '@bugtrack/browser';
import type { Span } from '@bugtrack/core';
import { createTransport, getCurrentScope, setCurrentClient } from '@bugtrack/core';
import type { MemoryHistory } from '@solidjs/router';
import { createMemoryHistory, MemoryRouter, Navigate, Route } from '@solidjs/router';
import { render, waitFor } from '@solidjs/testing-library';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserClient } from '../src';
import { solidRouterBrowserTracingIntegration, withBugTrackRouterRouting } from '../src/solidrouter';

// solid router uses `window.scrollTo` when navigating
vi.spyOn(global, 'scrollTo').mockImplementation(() => {});

const renderRouter = (BugTrackRouter: typeof MemoryRouter, history: MemoryHistory) =>
  render(() => (
    <BugTrackRouter history={history}>
      <Route path="/" component={() => <div>Home</div>} />
      <Route path="/about">
        <Route path="/" component={() => <div>About</div>} />
        <Route path="/us" component={() => <div>us</div>} />
      </Route>
      <Route path="/user">
        <Route path="/:id" component={() => <div>User</div>} />
        <Route path="/:id/post/:postId" component={() => <div>Post</div>} />
      </Route>
      <Route path="/navigate-to-about" component={() => <Navigate href="/about" />} />
      <Route path="/navigate-to-about-us" component={() => <Navigate href="/about/us" />} />
      <Route path="/navigate-to-user" component={() => <Navigate href="/user/5" />} />
      <Route path="/navigate-to-user-post" component={() => <Navigate href="/user/5/post/12" />} />
    </BugTrackRouter>
  ));

describe('solidRouterBrowserTracingIntegration', () => {
  function createMockBrowserClient(): BrowserClient {
    return new BrowserClient({
      integrations: [],
      tracesSampleRate: 1,
      transport: () => createTransport({ recordDroppedEvent: () => undefined }, _ => Promise.resolve({})),
      stackParser: () => [],
      _metadata: {
        sdk: {
          name: 'bugtrack.javascript.solid',
        },
      },
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    getCurrentScope().setClient(undefined);
  });

  it('starts a pageload span', () => {
    const spanStartMock = vi.fn();

    const client = createMockBrowserClient();
    setCurrentClient(client);

    client.on('spanStart', span => spanStartMock(spanToJSON(span)));
    client.addIntegration(solidRouterBrowserTracingIntegration());

    const history = createMemoryHistory();
    history.set({ value: '/' });

    expect(spanStartMock).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Pageload',
        attributes: expect.objectContaining({
          [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url',
          [BUGTRACK_OP]: 'pageload',
          [BUGTRACK_ORIGIN]: 'auto.pageload.browser',
        }),
      }),
    );
  });

  it('skips pageload span, with `instrumentPageLoad: false`', () => {
    const spanStartMock = vi.fn();

    const client = createMockBrowserClient();
    setCurrentClient(client);

    client.on('spanStart', span => spanStartMock(spanToJSON(span)));
    client.addIntegration(
      solidRouterBrowserTracingIntegration({
        instrumentPageLoad: false,
      }),
    );
    const BugTrackRouter = withBugTrackRouterRouting(MemoryRouter);

    const history = createMemoryHistory();
    history.set({ value: '/' });

    renderRouter(BugTrackRouter, history);

    expect(spanStartMock).not.toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Pageload',
        attributes: expect.objectContaining({
          [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url',
          [BUGTRACK_OP]: 'pageload',
          [BUGTRACK_ORIGIN]: 'auto.pageload.browser',
        }),
      }),
    );
  });

  it.each([
    ['', '/navigate-to-about', '/about', {}],
    ['for nested navigation', '/navigate-to-about-us', '/about/us', {}],
    ['for navigation with param', '/navigate-to-user', '/user/:id', { id: '5' }],
    [
      'for nested navigation with params',
      '/navigate-to-user-post',
      '/user/:id/post/:postId',
      { id: '5', postId: '12' },
    ],
  ])(
    'starts a parametrized navigation span %s',
    async (_itDescription, navigationPath, parametrizedRoute, expectedParams) => {
      const spans: Span[] = [];

      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.on('spanStart', span => {
        spans.push(span);
      });
      client.addIntegration(solidRouterBrowserTracingIntegration());
      const BugTrackRouter = withBugTrackRouterRouting(MemoryRouter);

      const history = createMemoryHistory();
      history.set({ value: navigationPath });

      renderRouter(BugTrackRouter, history);

      // Wait for the router transition to complete (Navigate redirects are async)
      await waitFor(() => {
        const navSpan = spans.find(s => spanToJSON(s).attributes['bugtrack.op'] === 'navigation');
        expect(navSpan).toBeDefined();

        const span = spanToJSON(navSpan!);
        expect(span.name).toBe(parametrizedRoute);
        expect(span.attributes).toMatchObject({
          [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
          [BUGTRACK_OP]: 'navigation',
          [BUGTRACK_ORIGIN]: 'auto.navigation.solid.solidrouter',
        });

        for (const [key, value] of Object.entries(expectedParams as Record<string, string>)) {
          expect(span.attributes![`url.path.parameter.${key}`]).toBe(value);
          expect(span.attributes![`params.${key}`]).toBe(value);
        }
      });
    },
  );

  it('skips navigation span, with `instrumentNavigation: false`', () => {
    const spanStartMock = vi.fn();

    const client = createMockBrowserClient();
    setCurrentClient(client);

    client.on('spanStart', span => spanStartMock(spanToJSON(span)));
    client.addIntegration(
      solidRouterBrowserTracingIntegration({
        instrumentNavigation: false,
      }),
    );
    const BugTrackRouter = withBugTrackRouterRouting(MemoryRouter);

    const history = createMemoryHistory();
    history.set({ value: '/navigate-to-about' });

    renderRouter(BugTrackRouter, history);

    expect(spanStartMock).not.toHaveBeenCalledWith(
      expect.objectContaining({
        name: '/about',
        attributes: expect.objectContaining({
          [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
          [BUGTRACK_OP]: 'navigation',
          [BUGTRACK_ORIGIN]: 'auto.navigation.solid.solidrouter',
        }),
      }),
    );
  });

  it("updates the scope's `transactionName` on a navigation", () => {
    const spanStartMock = vi.fn();

    const client = createMockBrowserClient();
    setCurrentClient(client);

    client.on('spanStart', span => {
      spanStartMock(spanToJSON(span));
    });
    client.addIntegration(solidRouterBrowserTracingIntegration());
    const BugTrackRouter = withBugTrackRouterRouting(MemoryRouter);

    const history = createMemoryHistory();
    history.set({ value: '/navigate-to-about' });

    renderRouter(BugTrackRouter, history);

    expect(getCurrentScope().getScopeData()?.transactionName).toBe('/about');
  });
});
