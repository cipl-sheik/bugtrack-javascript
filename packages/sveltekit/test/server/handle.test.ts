import * as NodeSDK from '@bugtrack/node';
import { describe, expect, it, vi } from 'vitest';
import { initCloudflareBugTrackHandle, bugtrackHandle } from '../../src/server';

describe('Node handle hooks', () => {
  // dumb test to ensure we continue exporting the request handlers
  it('should export all handlers from the Node SDK entry point', () => {
    expect(bugtrackHandle).toBeDefined();
    expect(initCloudflareBugTrackHandle).toBeDefined();
  });

  describe('initCloudflareBugTrackHandle', () => {
    it('inits BugTrack on the first call but not on subsequent calls', async () => {
      // @ts-expect-error - no need for an actual init call
      vi.spyOn(NodeSDK, 'init').mockImplementationOnce(() => {});

      const handle = initCloudflareBugTrackHandle({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });
      expect(handle).toBeDefined();

      // @ts-expect-error - no need to call with actual params
      await handle({ event: {}, resolve: () => Promise.resolve({}) });

      expect(NodeSDK.init).toHaveBeenCalledTimes(1);

      // @ts-expect-error - no need to call with actual params
      await handle({ event: {}, resolve: () => Promise.resolve({}) });

      expect(NodeSDK.init).toHaveBeenCalledTimes(1);
    });
  });
});
