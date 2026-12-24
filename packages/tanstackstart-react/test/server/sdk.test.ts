import * as BugTrackNode from '@bugtrack/node';
import { originalConsoleMethods } from '@bugtrack/core';
import { SDK_VERSION } from '@bugtrack/node';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { init } from '../../src/server';

const nodeInit = vi.spyOn(BugTrackNode, 'init');

describe('TanStack Start React Server SDK', () => {
  describe('init', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      BugTrackNode.getCurrentScope().setClient(undefined);
    });

    it('Adds TanStack Start React server metadata to the SDK options', () => {
      expect(nodeInit).not.toHaveBeenCalled();

      init({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      });

      const expectedMetadata = {
        _metadata: {
          optionsSetByUser: ['dsn'],
          sdk: {
            name: 'bugtrack.javascript.tanstackstart-react',
            version: SDK_VERSION,
            packages: [
              { name: 'npm:@bugtrack/tanstackstart-react', version: SDK_VERSION },
              { name: 'npm:@bugtrack/node', version: SDK_VERSION },
            ],
          },
        },
      };

      expect(nodeInit).toHaveBeenCalledTimes(1);
      expect(nodeInit).toHaveBeenLastCalledWith(expect.objectContaining(expectedMetadata));
    });

    it('returns client from init', () => {
      expect(init({})).not.toBeUndefined();
    });

    it('skips a second initialization and notifies that the `--import` preload is removable', () => {
      // `consoleSandbox` calls the method recorded in `originalConsoleMethods`, so a spy on `console.log` misses it.
      const logMock = vi.fn();
      const originalLog = originalConsoleMethods.log;
      originalConsoleMethods.log = logMock;

      try {
        const firstClient = init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });
        const secondClient = init({ dsn: 'https://other@dsn.ingest.bugtrack.io/42' });

        expect(nodeInit).toHaveBeenCalledTimes(1);
        expect(secondClient).toBe(firstClient);
        expect(BugTrackNode.getClient()).toBe(firstClient);
        expect(logMock).toHaveBeenCalledWith(expect.stringContaining('already initialized'));
      } finally {
        originalConsoleMethods.log = originalLog;
      }
    });

    it('initializes again after close()', async () => {
      const firstClient = init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });
      await BugTrackNode.close();

      const secondClient = init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(nodeInit).toHaveBeenCalledTimes(2);
      expect(secondClient).not.toBe(firstClient);
    });

    it('skips initialization while TanStack Start prerenders', () => {
      vi.stubEnv('TSS_PRERENDERING', 'true');

      try {
        expect(init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' })).toBeUndefined();
        expect(nodeInit).not.toHaveBeenCalled();
      } finally {
        vi.unstubAllEnvs();
      }
    });

    it('sets ignoreSpans to filter low-quality transactions', () => {
      init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(nodeInit).toHaveBeenCalledWith(
        expect.objectContaining({
          ignoreSpans: expect.arrayContaining([/\/node_modules\//, /\/@id\//, /\/@react-refresh/, /\/@vite\//]),
        }),
      );
    });

    it('preserves user-defined ignoreSpans', () => {
      init({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        ignoreSpans: [/custom-pattern/],
      });

      expect(nodeInit).toHaveBeenCalledWith(
        expect.objectContaining({
          ignoreSpans: expect.arrayContaining([/custom-pattern/, /\/@vite\//]),
        }),
      );
    });
  });
});
