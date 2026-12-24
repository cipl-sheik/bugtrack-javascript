import * as BugTrack from '@bugtrack/react';
import * as React from 'react';
import { Route, Routes } from 'react-router-dom';

const BugTrackRoutes = BugTrack.withBugTrackReactRouterV6Routing(Routes);
const InnerRoute = React.lazy(() => import('./LazyLoadedInnerRoute'));

const LazyLoadedUser = () => {
  return (
    <BugTrackRoutes>
      <Route
        path=":id/*"
        element={
          <React.Suspense fallback={<p>Loading...</p>}>
            <InnerRoute />
          </React.Suspense>
        }
      />
    </BugTrackRoutes>
  );
};

export default LazyLoadedUser;
