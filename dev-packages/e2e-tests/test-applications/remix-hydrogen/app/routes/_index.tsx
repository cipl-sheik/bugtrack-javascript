import { Link, useSearchParams } from '@remix-run/react';
import * as BugTrack from '@bugtrack/remix/cloudflare';

declare global {
  interface Window {
    capturedExceptionId?: string;
  }
}

export default function Index() {
  const [searchParams] = useSearchParams();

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
        onClick={() => {
          const eventId = BugTrack.captureException(new Error('I am an error!'));
          window.capturedExceptionId = eventId;
        }}
      />
      <Link to="/user/5" id="navigation">
        navigate
      </Link>
    </div>
  );
}
