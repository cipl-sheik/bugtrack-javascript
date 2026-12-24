import * as BugTrack from '@bugtrack/react';
import React from 'react';
import ReactDOM from 'react-dom/client';
import Index from './pages/Index';

BugTrack.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.REACT_APP_E2E_TEST_DSN,
  release: 'e2e-test',
  tunnel: 'http://localhost:3031/', // proxy server
});

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement, {
  onUncaughtError: BugTrack.reactErrorHandler((error, errorInfo) => {
    console.warn(error, errorInfo);
  }),
  onCaughtError: BugTrack.reactErrorHandler((error, errorInfo) => {
    console.warn(error, errorInfo);
  }),
});

root.render(
  <div>
    <Index />
  </div>,
);
