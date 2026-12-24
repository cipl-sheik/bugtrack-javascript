import * as BugTrackReact from '@bugtrack/react';
import { SDK_VERSION } from '@bugtrack/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { init } from '../../src/client';

const reactInit = vi.spyOn(BugTrackReact, 'init');

describe('TanStack Start React Client SDK', () => {
  describe('init', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      vi.unstubAllGlobals();
      BugTrackReact.getCurrentScope().setClient(undefined);
    });

    it('Adds TanStack Start React client metadata to the SDK options', () => {
      expect(reactInit).not.toHaveBeenCalled();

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
              { name: 'npm:@bugtrack/react', version: SDK_VERSION },
            ],
            settings: {
              infer_ip: 'auto',
            },
          },
        },
      };

      expect(reactInit).toHaveBeenCalledTimes(1);
      expect(reactInit).toHaveBeenLastCalledWith(expect.objectContaining(expectedMetadata));
    });

    it('returns client from init', () => {
      expect(init({})).not.toBeUndefined();
    });

    it('sets ignoreSpans to filter low-quality spans', () => {
      init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(reactInit).toHaveBeenCalledWith(
        expect.objectContaining({
          ignoreSpans: expect.arrayContaining([
            /\/node_modules\//,
            /\/favicon\.ico/,
            /\/@id\//,
            /\/@react-refresh/,
            /\/@tanstack-start\//,
            /\/@fs\//,
            /\/@vite\//,
          ]),
        }),
      );
    });

    it('preserves user-defined ignoreSpans', () => {
      init({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        ignoreSpans: [/custom-pattern/],
      });

      expect(reactInit).toHaveBeenCalledWith(
        expect.objectContaining({
          ignoreSpans: expect.arrayContaining([/custom-pattern/, /\/favicon\.ico/]),
        }),
      );
    });

    it('applies the managed tunnel route when no runtime tunnel is provided', () => {
      vi.stubGlobal('__BUGTRACK_TANSTACKSTART_TUNNEL_ROUTE__', '/managed-tunnel');

      init({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      });

      expect(reactInit).toHaveBeenLastCalledWith(expect.objectContaining({ tunnel: '/managed-tunnel' }));
    });
  });
});
