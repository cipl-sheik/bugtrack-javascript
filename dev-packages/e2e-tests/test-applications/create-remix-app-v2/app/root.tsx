import { cssBundleHref } from '@remix-run/css-bundle';
import { LinksFunction, MetaFunction, json } from '@remix-run/node';
import {
  Links,
  LiveReload,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
  useRouteError,
} from '@remix-run/react';
import { captureRemixErrorBoundaryError, withBugTrack } from '@bugtrack/remix';
import type { BugTrackMetaArgs } from '@bugtrack/remix';

export const links: LinksFunction = () => [...(cssBundleHref ? [{ rel: 'stylesheet', href: cssBundleHref }] : [])];

export const loader = () => {
  return json({
    ENV: {
      BUGTRACK_DSN: process.env.E2E_TEST_DSN,
      E2E_TEST_TRACE_LIFECYCLE: process.env.E2E_TEST_TRACE_LIFECYCLE,
    },
  });
};

export const meta = ({ data }: BugTrackMetaArgs<MetaFunction<typeof loader>>) => {
  return [
    {
      env: data.ENV,
    },
    {
      name: 'bugtrack-trace',
      content: data.bugtrackTrace,
    },
    {
      name: 'baggage',
      content: data.bugtrackBaggage,
    },
  ];
};

export function ErrorBoundary() {
  const error = useRouteError();
  const eventId = captureRemixErrorBoundaryError(error);

  return (
    <div>
      <span>ErrorBoundary Error</span>
      <span id="event-id">{eventId}</span>
    </div>
  );
}

function App() {
  const { ENV } = useLoaderData() as { ENV: { BUGTRACK_DSN: string } };

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.ENV = ${JSON.stringify(ENV)}`,
          }}
        />
        <Meta />
        <Links />
      </head>
      <body>
        <Outlet />
        <ScrollRestoration />
        <Scripts />
        <LiveReload />
      </body>
    </html>
  );
}

export default withBugTrack(App);
