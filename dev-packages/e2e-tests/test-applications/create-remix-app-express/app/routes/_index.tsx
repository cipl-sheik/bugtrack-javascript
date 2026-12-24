import { Link, useSearchParams } from '@remix-run/react';
import * as BugTrack from '@bugtrack/remix';
import { useEffect, useState } from 'react';

export default function Index() {
  const [searchParams] = useSearchParams();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (searchParams.get('tag')) {
    BugTrack.setTags({
      bugtrack_test: searchParams.get('tag'),
    });
  }

  return (
    <div>
      <input
        type="button"
        value="Capture Exception"
        id="exception-button"
        disabled={!hydrated}
        onClick={() => {
          throw new Error('I am an error!');
        }}
      />
      <Link to="/user/5" id="navigation">
        navigate
      </Link>
    </div>
  );
}
