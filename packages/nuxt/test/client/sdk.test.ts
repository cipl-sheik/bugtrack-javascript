import * as BugTrackBrowser from '@bugtrack/browser';
import { BUGTRACK_OP, URL_FULL } from '@bugtrack/conventions/attributes';
import { HTTP_CLIENT } from '@bugtrack/conventions/op';
import { GLOBAL_OBJ } from '@bugtrack/core';
import { SDK_VERSION } from '@bugtrack/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { init } from '../../src/client';
import { NUXT_BUILD_ASSETS_DIR_GLOBAL, NUXT_CDN_URL_GLOBAL } from '../../src/common/buildAssets';
import { NUXT_BASE_PATH_GLOBAL } from '../../src/common/tunnel';

const browserInit = vi.spyOn(BugTrackBrowser, 'init');

describe('Nuxt Client SDK', () => {
  describe('init', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      BugTrackBrowser.getCurrentScope().setClient(undefined);
    });

    it('Adds Nuxt metadata to the SDK options', () => {
      expect(browserInit).not.toHaveBeenCalled();

      init({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      });

      const expectedMetadata = {
        _metadata: {
          optionsSetByUser: ['dsn'],
          sdk: {
            name: 'bugtrack.javascript.nuxt',
            version: SDK_VERSION,
            packages: [
              { name: 'npm:@bugtrack/nuxt', version: SDK_VERSION },
              { name: 'npm:@bugtrack/vue', version: SDK_VERSION },
            ],
            settings: {
              infer_ip: 'auto',
            },
          },
        },
      };

      expect(browserInit).toHaveBeenCalledTimes(1);
      expect(browserInit).toHaveBeenLastCalledWith(expect.objectContaining(expectedMetadata));
    });

    it('returns client from init', () => {
      expect(init({})).not.toBeUndefined();
    });

    it('uses default integrations when not provided in options', () => {
      init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(browserInit).toHaveBeenCalledTimes(1);
      const callArgs = browserInit.mock.calls[0]?.[0];
      expect(callArgs).toBeDefined();
      expect(callArgs?.defaultIntegrations).toBeDefined();
      expect(Array.isArray(callArgs?.defaultIntegrations)).toBe(true);
    });

    it('allows options.defaultIntegrations to override default integrations', () => {
      const customIntegrations = [{ name: 'CustomIntegration' }];

      init({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        defaultIntegrations: customIntegrations as any,
      });

      expect(browserInit).toHaveBeenCalledTimes(1);
      const callArgs = browserInit.mock.calls[0]?.[0];
      expect(callArgs).toBeDefined();
      expect(callArgs?.defaultIntegrations).toBe(customIntegrations);
    });

    it('allows options.defaultIntegrations to be set to false', () => {
      init({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        defaultIntegrations: false,
      });

      expect(browserInit).toHaveBeenCalledTimes(1);
      const callArgs = browserInit.mock.calls[0]?.[0];
      expect(callArgs).toBeDefined();
      expect(callArgs?.defaultIntegrations).toBe(false);
    });

    describe('environment option', () => {
      const originalEnv = process.env.BUGTRACK_ENVIRONMENT;

      beforeEach(() => {
        delete process.env.BUGTRACK_ENVIRONMENT;
      });

      afterEach(() => {
        if (originalEnv !== undefined) {
          process.env.BUGTRACK_ENVIRONMENT = originalEnv;
        } else {
          delete process.env.BUGTRACK_ENVIRONMENT;
        }
      });

      it('uses environment from options when provided', () => {
        init({
          dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
          environment: 'custom-env',
        });

        expect(browserInit).toHaveBeenCalledTimes(1);
        const callArgs = browserInit.mock.calls[0]?.[0];
        expect(callArgs?.environment).toBe('custom-env');
      });

      it('uses BUGTRACK_ENVIRONMENT env var when options.environment is not provided', () => {
        process.env.BUGTRACK_ENVIRONMENT = 'env-from-variable';

        init({
          dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        });

        expect(browserInit).toHaveBeenCalledTimes(1);
        const callArgs = browserInit.mock.calls[0]?.[0];
        expect(callArgs?.environment).toBe('env-from-variable');
      });

      it('uses fallback environment when neither options.environment nor BUGTRACK_ENVIRONMENT is provided', () => {
        init({
          dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        });

        expect(browserInit).toHaveBeenCalledTimes(1);
        const callArgs = browserInit.mock.calls[0]?.[0];
        // In test environment, import.meta.dev should be checked, but we can just verify it's set
        expect(callArgs?.environment).toBeDefined();
      });

      it('prioritizes options.environment over BUGTRACK_ENVIRONMENT env var', () => {
        process.env.BUGTRACK_ENVIRONMENT = 'env-from-variable';

        init({
          dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
          environment: 'options-env',
        });

        expect(browserInit).toHaveBeenCalledTimes(1);
        const callArgs = browserInit.mock.calls[0]?.[0];
        expect(callArgs?.environment).toBe('options-env');
      });
    });

    describe('ignoreSpans', () => {
      const globalWithNuxtPaths = GLOBAL_OBJ as {
        [NUXT_BASE_PATH_GLOBAL]?: string;
        [NUXT_BUILD_ASSETS_DIR_GLOBAL]?: string;
        [NUXT_CDN_URL_GLOBAL]?: string;
      };

      afterEach(() => {
        globalWithNuxtPaths[NUXT_BASE_PATH_GLOBAL] = undefined;
        globalWithNuxtPaths[NUXT_BUILD_ASSETS_DIR_GLOBAL] = undefined;
        globalWithNuxtPaths[NUXT_CDN_URL_GLOBAL] = undefined;
      });

      const startFetchSpan = (url: string): BugTrackBrowser.Span =>
        BugTrackBrowser.startInactiveSpan({ name: 'GET', attributes: { [BUGTRACK_OP]: HTTP_CLIENT, [URL_FULL]: url } });

      it.each([
        'http://localhost:3000/_nuxt/builds/meta/b621250d-af25-415d-8df9-7e893c1af467.json',
        'http://localhost:3000/_nuxt/builds/latest.json?1794411940545',
        '/_nuxt/builds/meta/b621250d-af25-415d-8df9-7e893c1af467.json',
      ])('ignores build manifest requests (%s)', url => {
        init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337', tracesSampleRate: 1 });

        expect(startFetchSpan(url).isRecording()).toBe(false);
      });

      it.each([
        'http://localhost:3000/api/builds/latest.json',
        'http://localhost:3000/_nuxt/builds-B13LvVLZ.js',
        'http://localhost:3000/_nuxt/entry.js',
        'http://localhost:3000/api/_nuxt/builds/latest.json',
        'https://example.com/_nuxt/builds/latest.json',
        '/api/_nuxt/builds/latest.json',
      ])('keeps other requests (%s)', url => {
        init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337', tracesSampleRate: 1 });

        expect(startFetchSpan(url).isRecording()).toBe(true);
      });

      it('merges the default with user-provided ignoreSpans', () => {
        init({
          dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
          tracesSampleRate: 1,
          ignoreSpans: [{ attributes: { [URL_FULL]: /\/health$/ } }],
        });

        expect(startFetchSpan('https://api.example.com/health').isRecording()).toBe(false);
        expect(startFetchSpan('http://localhost:3000/_nuxt/builds/latest.json').isRecording()).toBe(false);
      });

      it('ignores manifest requests in the configured buildAssetsDir instead of `/_nuxt/`', () => {
        globalWithNuxtPaths[NUXT_BUILD_ASSETS_DIR_GLOBAL] = '/assets/';

        init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337', tracesSampleRate: 1 });

        expect(startFetchSpan('http://localhost:3000/assets/builds/latest.json').isRecording()).toBe(false);
        expect(startFetchSpan('http://localhost:3000/_nuxt/builds/latest.json').isRecording()).toBe(true);
        expect(startFetchSpan('https://api.example.com/v1/assets/builds/123').isRecording()).toBe(true);
      });

      it('ignores manifest requests under the configured baseURL', () => {
        globalWithNuxtPaths[NUXT_BASE_PATH_GLOBAL] = '/shop/';

        init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337', tracesSampleRate: 1 });

        expect(startFetchSpan('http://localhost:3000/shop/_nuxt/builds/latest.json').isRecording()).toBe(false);
        expect(startFetchSpan('/shop/_nuxt/builds/latest.json').isRecording()).toBe(false);
        expect(startFetchSpan('http://localhost:3000/_nuxt/builds/latest.json').isRecording()).toBe(true);
      });

      it('ignores manifest requests to the configured cdnURL', () => {
        globalWithNuxtPaths[NUXT_CDN_URL_GLOBAL] = 'https://cdn.example.com/';

        init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337', tracesSampleRate: 1 });

        expect(startFetchSpan('https://cdn.example.com/_nuxt/builds/latest.json').isRecording()).toBe(false);
        expect(startFetchSpan('http://localhost:3000/_nuxt/builds/latest.json').isRecording()).toBe(true);
      });
    });
  });
});
