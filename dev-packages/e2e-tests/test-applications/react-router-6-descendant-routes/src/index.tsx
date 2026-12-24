import * as BugTrack from '@bugtrack/react';
import React from 'react';
import ReactDOM from 'react-dom/client';
import {
  BrowserRouter,
  Outlet,
  Route,
  Routes,
  createRoutesFromChildren,
  matchRoutes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import Index from './pages/Index';

const replay = BugTrack.replayIntegration();

BugTrack.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.REACT_APP_E2E_TEST_DSN,
  integrations: [
    BugTrack.reactRouterV6BrowserTracingIntegration({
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

const BugTrackRoutes = BugTrack.withBugTrackReactRouterV6Routing(Routes);

const DetailsRoutes = () => (
  <BugTrackRoutes>
    <Route path=":detailId" element={<div id="details">Details</div>} />
  </BugTrackRoutes>
);

const DetailsRoutesAlternative = () => (
  <BugTrackRoutes>
    <Route path=":detailId" element={<div id="details">Details</div>} />
  </BugTrackRoutes>
);

const ViewsRoutes = () => (
  <BugTrackRoutes>
    <Route index element={<div id="views">Views</div>} />
    <Route path="views/:viewId/*" element={<DetailsRoutes />} />
    <Route path="old-views/:viewId/*" element={<DetailsRoutesAlternative />} />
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

// Descendant <Routes> whose matched route (`:id` via its index) sits above further non-wildcard nested
// child routes (`:sub`). The nested subtree must not steal the transaction name from the `child/*`
// parent - the pageload/navigation name should stay `/child/:id`, not `/:id/:sub` (see issue #22194).
const ChildRoutes = () => (
  <BugTrackRoutes>
    <Route path=":id">
      <Route index element={<div id="child">Child</div>} />
      <Route path=":sub">
        <Route index element={<div id="sub">Sub</div>} />
      </Route>
    </Route>
  </BugTrackRoutes>
);

// Deep wildcard chain: three levels of `/*` nesting.
// workspace/* → :teamId/* → :memberId
const DeepMemberRoutes = () => (
  <BugTrackRoutes>
    <Route path=":memberId" element={<div id="deep-member">Deep Member</div>} />
  </BugTrackRoutes>
);

const DeepTeamRoutes = () => (
  <BugTrackRoutes>
    <Route path=":teamId/*" element={<DeepMemberRoutes />} />
  </BugTrackRoutes>
);

// Two independent descendant <BugTrackRoutes> trees that each contribute a single-segment param leaf
// (`:fooId` / `:barId`). Because `allRoutes` is a shared module-level set, once both have mounted a
// navigation into one can pick up the param name from the other, yielding a hybrid name like
// `/bar/:fooId` instead of `/bar/:barId` (see issue #22782).
const FooRoutes = () => (
  <BugTrackRoutes>
    <Route path=":fooId" element={<div id="foo">Foo</div>} />
  </BugTrackRoutes>
);

const BarRoutes = () => (
  <BugTrackRoutes>
    <Route path=":barId" element={<div id="bar">Bar</div>} />
  </BugTrackRoutes>
);

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(
  <BrowserRouter>
    <BugTrackRoutes>
      <Route path="/" element={<Index />} />
      <Route path="child/*" element={<ChildRoutes />} />
      <Route path="workspace/*" element={<DeepTeamRoutes />} />
      <Route path="foo/*" element={<FooRoutes />} />
      <Route path="bar/*" element={<BarRoutes />} />
      <Route path="/*" element={<ProjectsRoutes />} />
    </BugTrackRoutes>
  </BrowserRouter>,
);
