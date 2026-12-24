/**
 * @vitest-environment jsdom
 */
import { createTransport, getCurrentScope, setCurrentClient } from '@bugtrack/core';
import { BUGTRACK_SEGMENT_NAME_SOURCE, URL_TEMPLATE, BUGTRACK_OP, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { render } from '@testing-library/react';
import * as React from 'react';
import {
  createRoutesFromChildren,
  matchRoutes,
  MemoryRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigationType,
  useRoutes,
} from 'react-router-6';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserClient } from '../src';
import { allRoutes } from '../src/reactrouter-compat-utils/instrumentation';
import {
  reactRouterV6BrowserTracingIntegration,
  withBugTrackReactRouterV6Routing,
  wrapUseRoutesV6,
} from '../src/reactrouterv6';

const mockStartBrowserTracingPageLoadSpan = vi.fn();
const mockStartBrowserTracingNavigationSpan = vi.fn();

const mockRootSpan = {
  updateName: vi.fn(),
  setAttribute: vi.fn(),
  getSpanJSON() {
    return { attributes: { 'bugtrack.op': 'pageload' } };
  },
  getStaticSpanJSON() {
    return { op: 'pageload' };
  },
};

vi.mock('@bugtrack/browser', async requireActual => {
  const actual = (await requireActual()) as any;
  return {
    ...actual,
    startBrowserTracingNavigationSpan: (...args: unknown[]) => {
      mockStartBrowserTracingNavigationSpan(...args);
      return actual.startBrowserTracingNavigationSpan(...args);
    },
    startBrowserTracingPageLoadSpan: (...args: unknown[]) => {
      mockStartBrowserTracingPageLoadSpan(...args);
      return actual.startBrowserTracingPageLoadSpan(...args);
    },
  };
});

async function coreMock(requireActual: () => Promise<any>) {
  return {
    ...(await requireActual()),
    getRootSpan: () => {
      return mockRootSpan;
    },
  };
}

vi.mock('@bugtrack/core', coreMock);
vi.mock('@bugtrack/core/browser', coreMock);

describe('React Router Descendant Routes', () => {
  function createMockBrowserClient(): BrowserClient {
    return new BrowserClient({
      integrations: [],
      tracesSampleRate: 1,
      transport: () => createTransport({ recordDroppedEvent: () => undefined }, _ => Promise.resolve({})),
      stackParser: () => [],
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    getCurrentScope().setClient(undefined);
    allRoutes.clear();
  });

  describe('withBugTrackReactRouterV6Routing', () => {
    it('keeps the parent path prefix for a descendant route with a percent-encoded parameter', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const BugTrackRoutes = withBugTrackReactRouterV6Routing(Routes);

      const ChildRouter = () => (
        <BugTrackRoutes>
          <Route path=":id" element={<div id="child">Child</div>} />
        </BugTrackRoutes>
      );

      const { container } = render(
        // What a browser's `location.pathname` holds for `/child/한글`
        <MemoryRouter initialEntries={['/child/%ED%95%9C%EA%B8%80']}>
          <BugTrackRoutes>
            <Route path="child/*" element={<ChildRouter />} />
          </BugTrackRoutes>
        </MemoryRouter>,
      );

      expect(container.innerHTML).toContain('Child');
      expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenCalledTimes(1);
      expect(getCurrentScope().getScopeData().transactionName).toEqual('/child/:id');
    });

    it('re-matches the descendant remainder without decoding it twice', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const BugTrackRoutes = withBugTrackReactRouterV6Routing(Routes);

      const ChildRouter = () => (
        <BugTrackRoutes>
          <Route path=":id" element={<div id="child">Child</div>} />
        </BugTrackRoutes>
      );

      try {
        const { container } = render(
          // `100%25` decodes to `100%`, which React Router cannot decode a second time
          <MemoryRouter initialEntries={['/child/100%25']}>
            <BugTrackRoutes>
              <Route path="child/*" element={<ChildRouter />} />
            </BugTrackRoutes>
          </MemoryRouter>,
        );

        expect(container.innerHTML).toContain('Child');
        expect(getCurrentScope().getScopeData().transactionName).toEqual('/child/:id');
        expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('could not be decoded'));
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('prefers a concrete sibling route over a descendant wildcard parent', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const BugTrackRoutes = withBugTrackReactRouterV6Routing(Routes);

      const ChildRouter = () => (
        <BugTrackRoutes>
          <Route path=":id">
            <Route index element={<div id="child">Child</div>} />
            <Route path=":sub">
              <Route index element={<div>Sub</div>} />
            </Route>
          </Route>
        </BugTrackRoutes>
      );

      const { container } = render(
        <MemoryRouter initialEntries={['/child/settings']}>
          <BugTrackRoutes>
            <Route path="child/settings" element={<div id="settings">Settings</div>} />
            <Route path="child/*" element={<ChildRouter />} />
          </BugTrackRoutes>
        </MemoryRouter>,
      );

      expect(container.innerHTML).toContain('Settings');
      expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenCalledTimes(1);
      expect(mockRootSpan.updateName).toHaveBeenLastCalledWith('/child/settings');
    });

    it('keeps the parent path prefix for a dynamic-lead descendant parent with non-wildcard nested children - pageload', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const BugTrackRoutes = withBugTrackReactRouterV6Routing(Routes);

      // The descendant parent has a dynamic leading segment (`:orgId/*`). The nested `:sub` subtree must
      // not steal the transaction name - it should stay `/:orgId/:id`, not `/:id/:sub`.
      const OrgRouter = () => (
        <BugTrackRoutes>
          <Route path=":id">
            <Route index element={<div id="org">Org</div>} />
            <Route path=":sub">
              <Route index element={<div>Sub</div>} />
            </Route>
          </Route>
        </BugTrackRoutes>
      );

      const { container } = render(
        <MemoryRouter initialEntries={['/acme/abc123']}>
          <BugTrackRoutes>
            <Route path=":orgId/*" element={<OrgRouter />} />
          </BugTrackRoutes>
        </MemoryRouter>,
      );

      expect(container.innerHTML).toContain('Org');

      expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenCalledTimes(1);
      expect(mockRootSpan.updateName).toHaveBeenLastCalledWith('/:orgId/:id');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(BUGTRACK_SEGMENT_NAME_SOURCE, 'route');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(URL_TEMPLATE, '/:orgId/:id');
    });

    it('keeps the parent path prefix for a dynamic-lead descendant parent with non-wildcard nested children - navigation', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const BugTrackRoutes = withBugTrackReactRouterV6Routing(Routes);

      const OrgRouter = () => (
        <BugTrackRoutes>
          <Route path=":id">
            <Route index element={<div id="org">Org</div>} />
            <Route path=":sub">
              <Route index element={<div>Sub</div>} />
            </Route>
          </Route>
        </BugTrackRoutes>
      );

      const { container } = render(
        <MemoryRouter initialEntries={['/']}>
          <BugTrackRoutes>
            <Route index element={<Navigate to="/acme/abc123" />} />
            <Route path=":orgId/*" element={<OrgRouter />} />
          </BugTrackRoutes>
        </MemoryRouter>,
      );

      expect(container.innerHTML).toContain('Org');
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenLastCalledWith(expect.any(BrowserClient), {
        name: '/:orgId/:id',
        attributes: {
          [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
          [URL_TEMPLATE]: '/:orgId/:id',
          [BUGTRACK_OP]: 'navigation',
          [BUGTRACK_ORIGIN]: 'auto.navigation.react.reactrouter_v6',
        },
      });
    });

    it('works with descendant wildcard routes with outlets', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );
      const BugTrackRoutes = withBugTrackReactRouterV6Routing(Routes);

      const DetailsRoutes = () => (
        <BugTrackRoutes>
          <Route path=":detailId" element={<div id="details">Details</div>} />
        </BugTrackRoutes>
      );

      const ViewsRoutes = () => (
        <BugTrackRoutes>
          <Route index element={<div id="views">Views</div>} />
          <Route path="views/:viewId/*" element={<DetailsRoutes />} />
        </BugTrackRoutes>
      );

      const ProjectsRoutes = () => (
        <BugTrackRoutes>
          <Route path="projects" element={<Outlet />}>
            <Route index element={<div>Project Page Root</div>} />
            <Route path="*" element={<Outlet />}>
              <Route path=":projectId/*" element={<ViewsRoutes />} />
            </Route>
          </Route>
        </BugTrackRoutes>
      );

      const { container } = render(
        <MemoryRouter initialEntries={['/']}>
          <BugTrackRoutes>
            <Route index element={<Navigate to="/projects/123/views/234/567" />} />
            <Route path="/*" element={<ProjectsRoutes />}></Route>
          </BugTrackRoutes>
        </MemoryRouter>,
      );

      expect(container.innerHTML).toContain('Details');
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenLastCalledWith(expect.any(BrowserClient), {
        name: '/projects/:projectId/views/:viewId/:detailId',
        attributes: {
          [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
          [URL_TEMPLATE]: '/projects/:projectId/views/:viewId/:detailId',
          [BUGTRACK_OP]: 'navigation',
          [BUGTRACK_ORIGIN]: 'auto.navigation.react.reactrouter_v6',
        },
      });
    });
  });

  describe('wrapUseRoutesV6', () => {
    it('works with descendant wildcard routes - pageload', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );

      const wrappedUseRoutes = wrapUseRoutesV6(useRoutes);

      const DetailsRoutes = () =>
        wrappedUseRoutes([
          {
            path: ':detailId',
            element: <div id="details">Details</div>,
          },
        ]);

      const ViewsRoutes = () =>
        wrappedUseRoutes([
          {
            index: true,
            element: <div id="views">Views</div>,
          },
          {
            path: 'views/:viewId/*',
            element: <DetailsRoutes />,
          },
        ]);

      const ProjectsRoutes = () =>
        wrappedUseRoutes([
          {
            path: 'projects/:projectId/*',
            element: <ViewsRoutes />,
          },
          {
            path: '*',
            element: <div>No Match Page</div>,
          },
        ]);

      const Routes = () =>
        wrappedUseRoutes([
          {
            path: '/*',
            element: <ProjectsRoutes />,
          },
        ]);

      const { container } = render(
        <MemoryRouter initialEntries={['/projects/123/views/456/789']}>
          <Routes />
        </MemoryRouter>,
      );

      expect(container.innerHTML).toContain('Details');
      expect(mockStartBrowserTracingPageLoadSpan).toHaveBeenCalledTimes(1);
      expect(mockRootSpan.updateName).toHaveBeenLastCalledWith('/projects/:projectId/views/:viewId/:detailId');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(BUGTRACK_SEGMENT_NAME_SOURCE, 'route');
      expect(mockRootSpan.setAttribute).toHaveBeenCalledWith(
        URL_TEMPLATE,
        '/projects/:projectId/views/:viewId/:detailId',
      );
    });

    it('works with descendant wildcard routes - navigation', () => {
      const client = createMockBrowserClient();
      setCurrentClient(client);

      client.addIntegration(
        reactRouterV6BrowserTracingIntegration({
          useEffect: React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes,
        }),
      );

      const wrappedUseRoutes = wrapUseRoutesV6(useRoutes);

      const DetailsRoutes = () =>
        wrappedUseRoutes([
          {
            path: ':detailId',
            element: <div id="details">Details</div>,
          },
        ]);

      const ViewsRoutes = () =>
        wrappedUseRoutes([
          {
            index: true,
            element: <div id="views">Views</div>,
          },
          {
            path: 'views/:viewId/*',
            element: <DetailsRoutes />,
          },
        ]);

      const ProjectsRoutes = () =>
        wrappedUseRoutes([
          {
            path: 'projects/:projectId/*',
            element: <ViewsRoutes />,
          },
          {
            path: '*',
            element: <div>No Match Page</div>,
          },
        ]);

      const Routes = () =>
        wrappedUseRoutes([
          {
            index: true,
            element: <Navigate to="/projects/123/views/456/789" />,
          },
          {
            path: '/*',
            element: <ProjectsRoutes />,
          },
        ]);

      const { container } = render(
        <MemoryRouter initialEntries={['/']}>
          <Routes />
        </MemoryRouter>,
      );

      expect(container.innerHTML).toContain('Details');
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenCalledTimes(1);
      expect(mockStartBrowserTracingNavigationSpan).toHaveBeenLastCalledWith(expect.any(BrowserClient), {
        name: '/projects/:projectId/views/:viewId/:detailId',
        attributes: {
          [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
          [URL_TEMPLATE]: '/projects/:projectId/views/:viewId/:detailId',
          [BUGTRACK_OP]: 'navigation',
          [BUGTRACK_ORIGIN]: 'auto.navigation.react.reactrouter_v6',
        },
      });
    });
  });
});
