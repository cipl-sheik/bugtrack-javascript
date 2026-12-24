import { Link } from 'react-router';
import * as BugTrack from '@bugtrack/react-router/cloudflare';

declare global {
  interface Window {
    capturedExceptionId?: string;
  }
}

export default function Index() {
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
