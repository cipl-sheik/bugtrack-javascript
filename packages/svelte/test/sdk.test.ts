/**
 * @vitest-environment jsdom
 */

import { SDK_VERSION } from '@bugtrack/browser';
import * as BugTrackBrowser from '@bugtrack/browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { init as svelteInit } from '../src/sdk';

const browserInit = vi.spyOn(BugTrackBrowser, 'init');

describe('Initialize Svelte SDk', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    BugTrackBrowser.getCurrentScope().setClient(undefined);
  });

  it('has the correct metadata', () => {
    svelteInit({
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    });

    const expectedMetadata = {
      _metadata: {
        optionsSetByUser: ['dsn'],
        sdk: {
          name: 'bugtrack.javascript.svelte',
          packages: [{ name: 'npm:@bugtrack/svelte', version: SDK_VERSION }],
          version: SDK_VERSION,
          settings: {
            infer_ip: 'auto',
          },
        },
      },
    };

    expect(browserInit).toHaveBeenCalledTimes(1);
    expect(browserInit).toHaveBeenLastCalledWith(expect.objectContaining(expectedMetadata));
  });

  it("doesn't add the default svelte metadata, if metadata is already passed", () => {
    svelteInit({
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      _metadata: {
        sdk: {
          name: 'bugtrack.javascript.sveltekit',
          version: SDK_VERSION,
          packages: [
            { name: 'npm:@bugtrack/sveltekit', version: SDK_VERSION },
            { name: 'npm:@bugtrack/svelte', version: SDK_VERSION },
          ],
          settings: {
            infer_ip: 'never',
          },
        },
      },
    });

    expect(browserInit).toHaveBeenCalledTimes(1);
    expect(browserInit).toHaveBeenLastCalledWith(
      expect.objectContaining({
        _metadata: {
          optionsSetByUser: ['dsn'],
          sdk: {
            name: 'bugtrack.javascript.sveltekit',
            version: SDK_VERSION,
            packages: [
              { name: 'npm:@bugtrack/sveltekit', version: SDK_VERSION },
              { name: 'npm:@bugtrack/svelte', version: SDK_VERSION },
            ],
            settings: {
              infer_ip: 'never',
            },
          },
        },
      }),
    );
  });

  it('returns client from init', () => {
    const client = svelteInit({
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    });

    expect(client).not.toBeUndefined();
  });
});
