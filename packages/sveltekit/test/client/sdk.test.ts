/**
 * @vitest-environment jsdom
 */

import type { BrowserClient } from '@bugtrack/svelte';
import { getMainCarrier } from '@bugtrack/core';
import * as BugTrackSvelte from '@bugtrack/svelte';
import { getClient, SDK_VERSION } from '@bugtrack/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { init } from '../../src/client';

const svelteInit = vi.spyOn(BugTrackSvelte, 'init');

describe('BugTrack client SDK', () => {
  describe('init', () => {
    afterEach(() => {
      vi.clearAllMocks();

      getMainCarrier().__BUGTRACK__ = undefined;
    });

    it('adds SvelteKit metadata to the SDK options', () => {
      expect(svelteInit).not.toHaveBeenCalled();

      init({});

      expect(svelteInit).toHaveBeenCalledTimes(1);
      expect(svelteInit).toHaveBeenCalledWith(
        expect.objectContaining({
          _metadata: {
            optionsSetByUser: [],
            sdk: {
              name: 'bugtrack.javascript.sveltekit',
              version: SDK_VERSION,
              packages: [
                { name: 'npm:@bugtrack/sveltekit', version: SDK_VERSION },
                { name: 'npm:@bugtrack/svelte', version: SDK_VERSION },
              ],
              settings: {
                infer_ip: 'auto',
              },
            },
          },
        }),
      );
    });

    describe('automatically added integrations', () => {
      it.each([
        ['tracesSampleRate', { tracesSampleRate: 0 }],
        ['tracesSampler', { tracesSampler: () => 1.0 }],
        ['no tracing option set', {}],
      ])('adds a browserTracingIntegration if tracing is enabled via %s', (_, tracingOptions) => {
        init({
          dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
          ...tracingOptions,
        });

        const browserTracing = getClient<BrowserClient>()?.getIntegrationByName('BrowserTracing');
        expect(browserTracing).toBeDefined();
      });

      it("doesn't add a browserTracingIntegration if `__BUGTRACK_TRACING__` is set to false", () => {
        // This is the closest we can get to unit-testing the `__BUGTRACK_TRACING__` tree-shaking guard
        // IRL, the code to add the integration would most likely be removed by the bundler.

        globalThis.__BUGTRACK_TRACING__ = false;

        init({
          dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
          tracesSampleRate: 1,
        });

        const browserTracing = getClient<BrowserClient>()?.getIntegrationByName('BrowserTracing');
        expect(browserTracing).toBeUndefined();

        delete globalThis.__BUGTRACK_TRACING__;
      });
    });

    it('returns client from init', () => {
      expect(init({})).not.toBeUndefined();
    });

    describe('release', () => {
      beforeEach(() => {
        BugTrackSvelte.getCurrentScope().setClient(undefined);
      });

      afterEach(() => {
        document.head.innerHTML = '';
      });

      it('uses the release that `bugtrackHandle` added to the page', () => {
        document.head.innerHTML = '<meta name="bugtrack-release" content="1.2.3"/>';

        const client = init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

        expect(client?.getOptions().release).toBe('1.2.3');
      });

      it('prefers an explicitly passed release over the one on the page', () => {
        document.head.innerHTML = '<meta name="bugtrack-release" content="1.2.3"/>';

        const client = init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337', release: 'explicit' });

        expect(client?.getOptions().release).toBe('explicit');
      });
    });
  });
});
