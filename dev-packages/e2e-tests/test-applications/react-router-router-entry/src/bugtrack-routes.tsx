import { wrapReactRouterRouting } from '@bugtrack/react/react-router';
import { Routes } from 'react-router';

// `wrapReactRouterRouting` runs here, at this module's evaluation time. Because `main.tsx` imports
// this module, that happens BEFORE `main.tsx` calls `BugTrack.init()`. This deliberately exercises the
// order-independence of the setup: wrapping the routes before BugTrack is initialized still instruments
// navigations once the app renders (the wrapper reads its config at render time, after init).
export const BugTrackRoutes = wrapReactRouterRouting(Routes);
