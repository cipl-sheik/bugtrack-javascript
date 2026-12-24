import { SDK_VERSION } from '@bugtrack/solid';
import * as BugTrackSolid from '@bugtrack/solid';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { init as solidStartInit } from '../../src/client';
import { solidRouterBrowserTracingIntegration } from '../../src/client/solidrouter';

const browserInit = vi.spyOn(BugTrackSolid, 'init');

describe('Initialize Solid Start SDK', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    BugTrackSolid.getCurrentScope().setClient(undefined);
  });

  it('has the correct metadata', () => {
    const client = solidStartInit({
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    });

    const expectedMetadata = {
      _metadata: {
        optionsSetByUser: ['dsn'],
        sdk: {
          name: 'bugtrack.javascript.solidstart',
          packages: [
            { name: 'npm:@bugtrack/solidstart', version: SDK_VERSION },
            { name: 'npm:@bugtrack/solid', version: SDK_VERSION },
          ],
          version: SDK_VERSION,
          settings: {
            infer_ip: 'auto',
          },
        },
      },
    };

    expect(client).not.toBeUndefined();
    expect(browserInit).toHaveBeenCalledTimes(1);
    expect(browserInit).toHaveBeenLastCalledWith(expect.objectContaining(expectedMetadata));
  });
});

describe('release', () => {
  beforeEach(() => {
    BugTrackSolid.getCurrentScope().setClient(undefined);
    document.head.innerHTML = '';
    delete BugTrackSolid.WINDOW.BUGTRACK_RELEASE;
  });

  it('reads the release from the `<meta>` tag the server adds to the page', () => {
    document.head.innerHTML = '<meta name="bugtrack-release" content="page-release">';

    const client = solidStartInit({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

    expect(client?.getOptions().release).toBe('page-release');
  });

  it('prefers the release passed to `init` over the page', () => {
    document.head.innerHTML = '<meta name="bugtrack-release" content="page-release">';

    const client = solidStartInit({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337', release: 'init-release' });

    expect(client?.getOptions().release).toBe('init-release');
  });

  it('keeps the release injected into the bundle when the page has none', () => {
    BugTrackSolid.WINDOW.BUGTRACK_RELEASE = { id: 'injected-release' };

    const client = solidStartInit({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

    expect(client?.getOptions().release).toBe('injected-release');
  });
});

describe('browserTracingIntegration', () => {
  beforeEach(() => {
    BugTrackSolid.getCurrentScope().setClient(undefined);
  });

  it('adds the `browserTracingIntegration` when `__BUGTRACK_TRACING__` is not set', () => {
    const client = solidStartInit({
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    });

    const browserTracingIntegration = client
      ?.getOptions()
      .integrations.find(integration => integration.name === 'BrowserTracing');
    expect(browserTracingIntegration).toBeDefined();
    // @ts-expect-error Non public field
    expect(browserTracingIntegration!.isDefaultInstance).toEqual(true);
  });

  it("doesn't add the `browserTracingIntegration` if `__BUGTRACK_TRACING__` is false", () => {
    // @ts-expect-error Test setup for build-time flag
    globalThis.__BUGTRACK_TRACING__ = false;

    const client = solidStartInit({
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    });

    const browserTracingIntegration = client
      ?.getOptions()
      .integrations.find(integration => integration.name === 'BrowserTracing');
    expect(browserTracingIntegration).toBeUndefined();

    // @ts-expect-error Test setup for build-time flag
    delete globalThis.__BUGTRACK_TRACING__;
  });

  it("doesn't add the default `browserTracingIntegration` if `solidBrowserTracingIntegration` was already passed in", () => {
    const client = solidStartInit({
      integrations: [solidRouterBrowserTracingIntegration()],
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    });

    const browserTracingIntegration = client
      ?.getOptions()
      .integrations.find(integration => integration.name === 'BrowserTracing');
    expect(browserTracingIntegration).toBeDefined();
    // @ts-expect-error Non public field
    expect(browserTracingIntegration!.isDefaultInstance).toBeUndefined();
  });
});
