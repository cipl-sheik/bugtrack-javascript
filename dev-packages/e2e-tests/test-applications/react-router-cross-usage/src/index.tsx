import * as BugTrack from '@bugtrack/react';
import React from 'react';
import ReactDOM from 'react-dom/client';
import {
  Outlet,
  Route,
  Routes,
  createRoutesFromChildren,
  matchRoutes,
  useLocation,
  useNavigationType,
  useRoutes,
  RouterProvider,
  createBrowserRouter,
} from 'react-router';
import Index from './pages/Index';

const replay = BugTrack.replayIntegration();

BugTrack.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.REACT_APP_E2E_TEST_DSN,
  integrations: [
    BugTrack.reactRouterBrowserTracingIntegration({
      useEffect: React.useEffect,
      useLocation,
      useNavigationType,
      createRoutesFromChildren,
      matchRoutes,
    }),
    replay,
  ],
  // We recommend adjusting this value in production, or using tracesSampler
  // for finer control
  tracesSampleRate: 1.0,
  release: 'e2e-test',

  // Always capture replays, so we can test this properly
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 0.0,

  tunnel: 'http://localhost:3031',
});

const BugTrackRoutes = BugTrack.wrapReactRouterRouting(Routes);
const bugtrackUseRoutes = BugTrack.wrapUseRoutes(useRoutes);
const bugtrackCreateBrowserRouter = BugTrack.wrapCreateBrowserRouter(createBrowserRouter);

const DetailsRoutes = () =>
  bugtrackUseRoutes([
    {
      path: ':detailId',
      element: <div id="details">Details</div>,
    },
  ]);

const DetailsRoutesAlternative = () => (
  <BugTrackRoutes>
    <Route path=":detailId" element={<div id="details">Details</div>} />
  </BugTrackRoutes>
);

const ViewsRoutes = () =>
  bugtrackUseRoutes([
    {
      index: true,
      element: <div id="views">Views</div>,
    },
    {
      path: 'views/:viewId/*',
      element: <DetailsRoutes />,
    },
    {
      path: 'old-views/:viewId/*',
      element: <DetailsRoutesAlternative />,
    },
  ]);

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

const router = bugtrackCreateBrowserRouter([
  {
    path: '/post/:post',
    element: <div>Post</div>,
    children: [
      { index: true, element: <div>Post Index</div> },
      { path: '/post/:post/related', element: <div>Related Posts</div> },
    ],
  },
  {
    children: [
      {
        path: '/',
        element: <Index />,
      },
      {
        path: '/*',
        element: <ProjectsRoutes />,
      },
    ],
  },
]);

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(<RouterProvider router={router} />);
