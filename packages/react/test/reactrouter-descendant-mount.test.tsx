/**
 * @vitest-environment jsdom
 */
import { BUGTRACK_OP, BUGTRACK_SEGMENT_NAME_SOURCE, URL_TEMPLATE } from '@bugtrack/conventions/attributes';
import type { Span } from '@bugtrack/core';
import { createTransport, getCurrentScope, setCurrentClient, spanToJSON } from '@bugtrack/core';
import { act, cleanup, render } from '@testing-library/react';
import * as React from 'react';
import type { NavigateFunction, RouteObject } from 'react-router-6';
import {
  createRoutesFromChildren,
  matchRoutes,
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useNavigationType,
  useRoutes,
} from 'react-router-6';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BrowserClient } from '../src';
import { allRoutes } from '../src/reactrouter-compat-utils/instrumentation';
import {
  reactRouterV6BrowserTracingIntegration,
  withBugTrackReactRouterV6Routing,
  wrapUseRoutesV6,
} from '../src/reactrouterv6';

const BugTrackRoutes = withBugTrackReactRouterV6Routing(Routes);
const useBugTrackRoutes = wrapUseRoutesV6(useRoutes);

let navigate: NavigateFunction;

function NavigateGrabber(): null {
  const currentNavigate = useNavigate();
  React.useEffect(() => {
    navigate = currentNavigate;
  }, [currentNavigate]);
  return null;
}

function WithRoutesComponent(): React.ReactElement {
  return (
    <BugTrackRoutes>
      <Route path="/home" element={<div>Home</div>} />
      <Route
        path="/users/*"
        element={
          <BugTrackRoutes>
            <Route path=":id/settings" element={<div>Settings</div>} />
          </BugTrackRoutes>
        }
      />
      <Route
        path="/teams/*"
        element={
          <BugTrackRoutes>
            <Route
              path=":teamId/*"
              element={
                <BugTrackRoutes>
                  <Route path="members/:memberId" element={<div>Member</div>} />
                </BugTrackRoutes>
              }
            />
          </BugTrackRoutes>
        }
      />
    </BugTrackRoutes>
  );
}

function RoutesFromConfig({ routes }: { routes: RouteObject[] }): React.ReactElement | null {
  return useBugTrackRoutes(routes);
}

const memberRoutes: RouteObject[] = [{ path: 'members/:memberId', element: <div>Member</div> }];
const teamRoutes: RouteObject[] = [{ path: ':teamId/*', element: <RoutesFromConfig routes={memberRoutes} /> }];
const userRoutes: RouteObject[] = [{ path: ':id/settings', element: <div>Settings</div> }];
const rootRoutes: RouteObject[] = [
  { path: '/home', element: <div>Home</div> },
  { path: '/users/*', element: <RoutesFromConfig routes={userRoutes} /> },
  { path: '/teams/*', element: <RoutesFromConfig routes={teamRoutes} /> },
];

function WithUseRoutes(): React.ReactElement {
  return <RoutesFromConfig routes={rootRoutes} />;
}

describe('descendant `<Routes>` mounting', () => {
  let rootSpans: Span[];

  function setup(): void {
    const client = new BrowserClient({
      integrations: [],
      tracesSampleRate: 1,
      traceLifecycle: 'static',
      transport: () => createTransport({ recordDroppedEvent: () => undefined }, _ => Promise.resolve({})),
      stackParser: () => [],
    });
    setCurrentClient(client);
    client.on('spanStart', span => {
      if (['pageload', 'navigation'].includes(spanToJSON(span).attributes[BUGTRACK_OP] as string)) {
        rootSpans.push(span);
      }
    });
    client.addIntegration(
      reactRouterV6BrowserTracingIntegration({
        useLocation,
        useNavigationType,
        createRoutesFromChildren,
        matchRoutes,
      }),
    );
  }

  function getRootSpans(): unknown[] {
    return rootSpans.map(span => {
      const { name, attributes } = spanToJSON(span);
      return [attributes[BUGTRACK_OP], name, attributes[URL_TEMPLATE], attributes[BUGTRACK_SEGMENT_NAME_SOURCE]];
    });
  }

  function renderAt(pathname: string, children: React.ReactNode): void {
    render(
      <MemoryRouter initialEntries={[pathname]}>
        <NavigateGrabber />
        {children}
      </MemoryRouter>,
    );
  }

  beforeEach(() => {
    rootSpans = [];
    getCurrentScope().setClient(undefined);
    allRoutes.clear();
  });

  afterEach(() => {
    cleanup();
    rootSpans.forEach(span => span.end());
  });

  describe.each([
    ['withBugTrackReactRouterV6Routing', WithRoutesComponent],
    ['wrapUseRoutesV6', WithUseRoutes],
  ])('%s', (_, App) => {
    it('names the pageload after the descendant route it started on', () => {
      setup();
      renderAt('/users/1/settings', <App />);

      expect(getRootSpans()).toEqual([['pageload', '/users/:id/settings', '/users/:id/settings', 'route']]);
    });

    it('does not rename the open pageload span when navigating into descendant routes', () => {
      setup();
      renderAt('/home', <App />);
      act(() => navigate('/users/1/settings'));

      expect(getRootSpans()).toEqual([
        ['pageload', '/home', '/home', 'route'],
        ['navigation', '/users/:id/settings', '/users/:id/settings', 'route'],
      ]);
    });

    it('does not rename the open span when several levels of descendant routes mount at once', () => {
      setup();
      renderAt('/home', <App />);
      act(() => navigate('/teams/1/members/2'));

      expect(getRootSpans()).toEqual([
        ['pageload', '/home', '/home', 'route'],
        ['navigation', '/teams/:teamId/members/:memberId', '/teams/:teamId/members/:memberId', 'route'],
      ]);
    });

    it('does not rename the previous navigation span when navigating between descendant routes', () => {
      setup();
      renderAt('/home', <App />);
      act(() => navigate('/users/1/settings'));
      act(() => navigate('/teams/1/members/2'));

      expect(getRootSpans()).toEqual([
        ['pageload', '/home', '/home', 'route'],
        ['navigation', '/users/:id/settings', '/users/:id/settings', 'route'],
        ['navigation', '/teams/:teamId/members/:memberId', '/teams/:teamId/members/:memberId', 'route'],
      ]);
    });
  });

  describe('descendant routes mounting late at the same location', () => {
    let showDescendant: () => void = () => undefined;

    function Late({ children }: { children: React.ReactElement }): React.ReactElement | null {
      const [isLoaded, setIsLoaded] = React.useState(false);
      React.useEffect(() => {
        showDescendant = () => setIsLoaded(true);
      }, []);
      return isLoaded ? children : null;
    }

    function OuterWithLocationOverride({ children }: { children: React.ReactNode }): React.ReactElement {
      return <BugTrackRoutes location={useLocation().pathname}>{children}</BugTrackRoutes>;
    }

    function InnerWithLocationOverride(): React.ReactElement | null {
      return useBugTrackRoutes(userRoutes, { pathname: useLocation().pathname });
    }

    const innerRoutes = (
      <BugTrackRoutes>
        <Route path=":id/settings" element={<div>Settings</div>} />
      </BugTrackRoutes>
    );

    const innerRoutesWithOverride = <InnerWithLocationOverride />;

    it.each([
      ['without a location override', BugTrackRoutes, innerRoutes],
      ['when the outer location override drops the query', OuterWithLocationOverride, innerRoutes],
      ['when the inner location override drops the query', BugTrackRoutes, innerRoutesWithOverride],
    ])('still names the open span %s', (_, Outer, inner) => {
      setup();
      renderAt(
        '/users/1/settings?tab=a',
        <Outer>
          <Route path="/users/*" element={<Late>{inner}</Late>} />
        </Outer>,
      );
      expect(getRootSpans()).not.toEqual([['pageload', '/users/:id/settings', '/users/:id/settings', 'route']]);

      act(() => showDescendant());
      expect(getRootSpans()).toEqual([['pageload', '/users/:id/settings', '/users/:id/settings', 'route']]);
    });
  });

  it('does not rename the open span on a replacing navigation, which starts no span of its own', () => {
    setup();
    renderAt('/home', <WithRoutesComponent />);
    act(() => navigate('/teams/1/members/2', { replace: true }));

    expect(getRootSpans()).toEqual([['pageload', '/home', '/home', 'route']]);
  });
});
