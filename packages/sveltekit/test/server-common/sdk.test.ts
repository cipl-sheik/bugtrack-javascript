import { getMainCarrier } from '@bugtrack/core';
import type { NodeClient } from '@bugtrack/node';
import * as BugTrackNode from '@bugtrack/node';
import { getClient, SDK_VERSION } from '@bugtrack/node';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { init } from '../../src/server/sdk';

const nodeInit = vi.spyOn(BugTrackNode, 'init');

describe('BugTrack server SDK', () => {
  describe('init', () => {
    afterEach(() => {
      vi.clearAllMocks();

      getMainCarrier().__BUGTRACK__ = undefined;
    });

    it('adds SvelteKit metadata to the SDK options', () => {
      expect(nodeInit).not.toHaveBeenCalled();

      init({});

      expect(nodeInit).toHaveBeenCalledTimes(1);
      expect(nodeInit).toHaveBeenCalledWith(
        expect.objectContaining({
          _metadata: {
            optionsSetByUser: [],
            sdk: {
              name: 'bugtrack.javascript.sveltekit',
              version: SDK_VERSION,
              packages: [
                { name: 'npm:@bugtrack/sveltekit', version: SDK_VERSION },
                { name: 'npm:@bugtrack/node', version: SDK_VERSION },
              ],
            },
          },
        }),
      );
    });

    it('adds rewriteFramesIntegration by default', () => {
      init({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      });

      const rewriteFramesIntegration = getClient<NodeClient>()?.getIntegrationByName('RewriteFrames');
      expect(rewriteFramesIntegration).toBeDefined();
    });

    it('adds vercelCronsIntegration by default', () => {
      init({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      });

      expect(getClient<NodeClient>()?.getIntegrationByName('VercelCrons')).toBeDefined();
    });

    it('returns client from init', () => {
      expect(init({})).not.toBeUndefined();
    });
  });
});
