import { bugtrackBunPlugin } from '@bugtrack/bun/plugin';
import { startMockBugTrackServer } from '@bugtrack-internal/test-utils';

// `kept`: the app turns source maps on itself, and BugTrack keeps them after the upload.
// `delete-all`: the app turns source maps on itself, and BugTrack removes them.
const variant = process.env.E2E_VARIANT;

// Bun builds faster than a separate server process starts, so the server runs in this process.
const mockBugTrackServer = startMockBugTrackServer({ org: 'test-org' });

try {
  await Bun.build({
    entrypoints: ['src/index.ts'],
    outdir: 'dist',
    target: 'bun',
    // The dynamic import in the entry point becomes a second bundle with its own source map.
    splitting: true,
    sourcemap: variant ? 'linked' : undefined,
    plugins: [
      bugtrackBunPlugin({
        url: mockBugTrackServer.url,
        authToken: 'fake-auth-token',
        org: 'test-org',
        project: 'test-project',
        release: { name: 'test-release' },
        debug: true,
        sourcemaps: variant === 'delete-all' ? { delete: true } : undefined,
      }),
    ],
  });
} finally {
  mockBugTrackServer.close();
}
