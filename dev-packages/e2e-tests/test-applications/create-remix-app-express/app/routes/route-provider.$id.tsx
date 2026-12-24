import * as BugTrack from '@bugtrack/remix';
import { useEffect, useState } from 'react';

export default function RouteProvider() {
  const [route, setRoute] = useState<string>();

  useEffect(() => {
    setRoute(BugTrack.resolveCurrentRoute() ?? 'unresolved');
  }, []);

  return <div id="resolved-route">{route}</div>;
}
