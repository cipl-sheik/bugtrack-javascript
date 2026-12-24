import * as BugTrack from '@bugtrack/tanstackstart-react';
import { createRouter } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';

export const getRouter = () => {
  const router = createRouter({
    routeTree,
    scrollRestoration: true,
  });

  if (!router.isServer) {
    BugTrack.addIntegration(BugTrack.tanstackRouterBrowserTracingIntegration(router));
  }

  return router;
};
