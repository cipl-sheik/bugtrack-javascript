import * as BugTrack from '@bugtrack/react';
import { createBrowserHistory } from 'history';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { Route, Router, Switch } from 'react-router-dom';
import Index from './pages/Index';
import User from './pages/User';

const replay = BugTrack.replayIntegration();

const history = createBrowserHistory();

BugTrack.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.REACT_APP_E2E_TEST_DSN,
  integrations: [BugTrack.reactRouterV5BrowserTracingIntegration({ history }), replay],
  // We recommend adjusting this value in production, or using tracesSampler
  // for finer control
  tracesSampleRate: 1.0,
  release: 'e2e-test',
  tunnel: 'http://localhost:3031/', // proxy server

  // Always capture replays, so we can test this properly
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 0.0,
});

// Create Custom BugTrack Route component
export const BugTrackRoute = BugTrack.withBugTrackRouting(Route);

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(
  <Router history={history}>
    <Switch>
      <BugTrackRoute path="/user/:id" component={User} />
      <BugTrackRoute path="/" component={Index} />
    </Switch>
  </Router>,
);
