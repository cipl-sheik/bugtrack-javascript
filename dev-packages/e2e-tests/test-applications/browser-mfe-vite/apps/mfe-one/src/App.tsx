import React, { useEffect } from 'react';
import * as BugTrack from '@bugtrack/browser';

function MfeOne() {
  useEffect(() => {
    BugTrack.withScope(scope => {
      scope.setTag('mfe.name', 'mfe-one');
      fetch('http://localhost:6969/api/mfe-one-data');
    });
  }, []);

  return <div id="mfe-one">MFE One</div>;
}

export default MfeOne;
