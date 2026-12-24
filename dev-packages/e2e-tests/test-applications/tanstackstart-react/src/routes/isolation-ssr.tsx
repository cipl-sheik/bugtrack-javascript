import * as BugTrack from '@bugtrack/tanstackstart-react';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/isolation-ssr')({
  loader: () => {
    BugTrack.setTag('ssr-tag', 'from-ssr');
  },
  component: () => <div>Isolation SSR</div>,
});
