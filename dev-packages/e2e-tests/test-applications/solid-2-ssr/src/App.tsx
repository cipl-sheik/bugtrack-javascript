import { withBugTrackRouterRouting } from '@bugtrack/solid/solid2/solidrouter';
import { createRouter } from '@solidjs/router';
import Home from './Home';
import SsrError from './SsrError';
import User from './User';

const Router = withBugTrackRouterRouting(
  createRouter({
    routes: [
      { path: '/', component: Home },
      { path: '/ssr-error', component: SsrError },
      { path: '/user/:id', component: User },
    ],
  }),
);

export default function App() {
  return <Router />;
}
