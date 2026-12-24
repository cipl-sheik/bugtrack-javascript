import * as BugTrack from '@bugtrack/react';
import * as React from 'react';
import { Route, Routes } from 'react-router-dom';

const BugTrackRoutes = BugTrack.withBugTrackReactRouterV6Routing(Routes);

const InnerRoute = () => (
  <BugTrackRoutes>
    <Route path=":innerId" element={<p id="content">I am a lazy loaded user</p>} />
  </BugTrackRoutes>
);

export default InnerRoute;
