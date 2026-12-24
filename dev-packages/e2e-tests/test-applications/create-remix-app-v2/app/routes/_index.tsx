import { Link, useSearchParams } from '@remix-run/react';
import * as BugTrack from '@bugtrack/remix';

export default function Index() {
  const [searchParams] = useSearchParams();

  if (searchParams.get('tag')) {
    BugTrack.setTag('bugtrack_test', searchParams.get('tag'));
  }

  return (
    <div>
      <input
        type="button"
        value="Capture Exception"
        id="exception-button"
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
