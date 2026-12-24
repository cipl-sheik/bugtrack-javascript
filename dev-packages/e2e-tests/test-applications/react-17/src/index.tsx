import * as BugTrack from '@bugtrack/react';
import React from 'react';
import ReactDOM from 'react-dom';
import {
  BrowserRouter,
  Route,
  Routes,
  createRoutesFromChildren,
  matchRoutes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import Index from './pages/Index';
import User from './pages/User';

const replay = BugTrack.replayIntegration();

BugTrack.init({
  traceLifecycle: process.env.REACT_APP_E2E_TEST_TRACE_LIFECYCLE === 'static' ? 'static' : undefined,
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

function App() {
  return (
    <BugTrack.ErrorBoundary>
      <BrowserRouter>
        <BugTrackRoutes>
          <Route path="/" element={<Index />} />
          <Route path="/user/:id" element={<User />} />
        </BugTrackRoutes>
      </BrowserRouter>
    </BugTrack.ErrorBoundary>
  );
}

ReactDOM.render(<App />, document.getElementById('root'));
