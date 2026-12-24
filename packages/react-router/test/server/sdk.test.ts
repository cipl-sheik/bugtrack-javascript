import type { Integration } from '@bugtrack/core';
import { getMainCarrier } from '@bugtrack/core';
import type { NodeClient } from '@bugtrack/node';
import * as BugTrackNode from '@bugtrack/node';
import { SDK_VERSION } from '@bugtrack/node';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as LowQualityModule from '../../src/server/integration/lowQualityTransactionsFilterIntegration';
import { init as reactRouterInit } from '../../src/server/sdk';

const nodeInit = vi.spyOn(BugTrackNode, 'init');

describe('React Router server SDK', () => {
  describe('init', () => {
    afterEach(() => {
      vi.clearAllMocks();

      getMainCarrier().__BUGTRACK__ = undefined;
    });

    it('adds React Router metadata to the SDK options', () => {
      expect(nodeInit).not.toHaveBeenCalled();

      reactRouterInit({});

      expect(nodeInit).toHaveBeenCalledTimes(1);
      expect(nodeInit).toHaveBeenCalledWith(
        expect.objectContaining({
          _metadata: {
            optionsSetByUser: [],
            sdk: {
              name: 'bugtrack.javascript.react-router',
              version: SDK_VERSION,
              packages: [
                { name: 'npm:@bugtrack/react-router', version: SDK_VERSION },
                { name: 'npm:@bugtrack/node', version: SDK_VERSION },
              ],
            },
          },
        }),
      );
    });

    it('returns client from init', () => {
      const client = reactRouterInit({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      }) as NodeClient;
      expect(client).not.toBeUndefined();
    });

    it.each([
      { value: 'false', defaultIntegrations: false as const },
      { value: 'an empty array', defaultIntegrations: [] },
    ])('disables default integrations when set to $value', ({ defaultIntegrations }) => {
      const client = reactRouterInit({ defaultIntegrations });

      expect(client?.getOptions().integrations.map(integration => integration.name)).toEqual(['SpanStreaming']);
    });

    it('replaces default integrations with a custom array', () => {
      const integration = { name: 'CustomIntegration' };

      const client = reactRouterInit({ defaultIntegrations: [integration] });

      expect(client?.getOptions().integrations.map(integration => integration.name)).toEqual([
        'CustomIntegration',
        'SpanStreaming',
      ]);
    });

    it('adds the low quality transactions filter integration by default', () => {
      const filterSpy = vi.spyOn(LowQualityModule, 'lowQualityTransactionsFilterIntegration');

      reactRouterInit({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      });

      expect(filterSpy).toHaveBeenCalled();

      expect(nodeInit).toHaveBeenCalledTimes(1);
      const initOptions = nodeInit.mock.calls[0]?.[0];

      expect(initOptions).toBeDefined();

      const defaultIntegrations = initOptions?.defaultIntegrations as Integration[];
      expect(Array.isArray(defaultIntegrations)).toBe(true);

      const filterIntegration = defaultIntegrations.find(
        integration => integration.name === 'LowQualityTransactionsFilter',
      );

      expect(filterIntegration).toBeDefined();
    });

    it('adds reactRouterServer integration by default', () => {
      reactRouterInit({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      });

      expect(nodeInit).toHaveBeenCalledTimes(1);
      const initOptions = nodeInit.mock.calls[0]?.[0];
      const defaultIntegrations = initOptions?.defaultIntegrations as Integration[];

      const reactRouterServerIntegration = defaultIntegrations.find(
        integration => integration.name === 'ReactRouterServer',
      );

      expect(reactRouterServerIntegration).toBeDefined();
    });
  });
});
