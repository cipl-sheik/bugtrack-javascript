import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/error')({
  server: {
    handlers: {
      GET: async () => {
        throw new Error('BugTrack API Route Test Error');
      },
    },
  },
});
