import {
  BUGTRACK_SEGMENT_NAME_SOURCE,
  CODE_FUNCTION_NAME,
  BUGTRACK_OP,
  BUGTRACK_ORIGIN,
} from '@bugtrack/conventions/attributes';
import * as BugTrackCore from '@bugtrack/core';
import * as BugTrackCoreServer from '@bugtrack/core/server';
import * as BugTrackNode from '@bugtrack/node';
import { createTransport, NodeClient, setCurrentClient, spanToJSON } from '@bugtrack/node';
import { redirect } from '@solidjs/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { withServerActionInstrumentation } from '../../src/server';

const mockCaptureException = vi.spyOn(BugTrackNode, 'captureException').mockImplementation(() => '');
const mockFlush = vi.spyOn(BugTrackCoreServer, 'flushIfServerless').mockImplementation(async () => {});
const mockGetActiveSpan = vi.spyOn(BugTrackCore, 'getActiveSpan');

const mockGetRequestEvent = vi.fn();
vi.mock('solid-js/web', async () => {
  const original = await vi.importActual('solid-js/web');
  return {
    ...original,
    getRequestEvent: (...args: unknown[]) => mockGetRequestEvent(...args),
  };
});

describe('withServerActionInstrumentation', () => {
  function createMockNodeClient(): NodeClient {
    return new NodeClient({
      integrations: [],
      tracesSampleRate: 1,
      transport: () => createTransport({ recordDroppedEvent: () => undefined }, _ => Promise.resolve({})),
      stackParser: () => [],
      _metadata: {
        sdk: {
          name: 'bugtrack.javascript.solidstart',
        },
      },
    });
  }

  // Mimics a server action function using bugtrack instrumentation
  const serverActionGetPrefecture = async function getPrefecture() {
    return withServerActionInstrumentation('getPrefecture', () => {
      return { prefecture: 'Kagoshima' };
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    BugTrackCore.getMainCarrier().__BUGTRACK__ = undefined;
  });

  afterEach(() => {
    mockCaptureException.mockClear();
  });

  it('calls captureException', async () => {
    const error = new Error('Sample server action error');
    const serverAction = async function getData() {
      return withServerActionInstrumentation('getData', () => {
        throw error;
      });
    };

    const res = serverAction();
    await expect(res).rejects.toThrow();

    expect(mockCaptureException).toHaveBeenCalledTimes(1);
    expect(mockCaptureException).toHaveBeenCalledWith(error, {
      mechanism: { handled: false, type: 'auto.function.solidstart' },
    });
  });

  it("doesn't call captureException for thrown redirects", async () => {
    const serverRedirectAction = async function getData() {
      return withServerActionInstrumentation('getData', () => {
        throw redirect('/');
      });
    };

    const res = serverRedirectAction();
    await expect(res).rejects.toThrow();

    expect(mockCaptureException).not.toHaveBeenCalled();
  });

  it('calls `startSpan`', async () => {
    const spanStartMock = vi.fn();
    const client = createMockNodeClient();
    setCurrentClient(client);

    client.on('spanStart', span => spanStartMock(spanToJSON(span)));

    await serverActionGetPrefecture();
    expect(spanStartMock).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'getPrefecture',
        attributes: expect.objectContaining({
          [BUGTRACK_OP]: 'function',
          [CODE_FUNCTION_NAME]: 'getPrefecture',
          [BUGTRACK_SEGMENT_NAME_SOURCE]: 'component',
          [BUGTRACK_ORIGIN]: 'auto.function.solidstart',
        }),
      }),
    );
  });

  it('calls `flush` if lambda', async () => {
    vi.stubEnv('LAMBDA_TASK_ROOT', '1');

    await serverActionGetPrefecture();
    expect(mockFlush).toHaveBeenCalledTimes(1);
  });

  it('calls `flush` if vercel', async () => {
    vi.stubEnv('VERCEL', '1');

    await serverActionGetPrefecture();
    expect(mockFlush).toHaveBeenCalledTimes(1);
  });

  it('sets a server action name on the active span', async () => {
    const span = new BugTrackCore.BugTrackSpan({
      attributes: {
        'http.target': '/_server',
        [BUGTRACK_OP]: 'http.server',
      },
    });
    mockGetActiveSpan.mockReturnValue(span);
    const mockSpanSetAttribute = vi.spyOn(span, 'setAttribute');

    const getPrefecture = async function load() {
      return withServerActionInstrumentation('getPrefecture', () => {
        return { prefecture: 'Kagoshima' };
      });
    };

    await getPrefecture();

    expect(mockGetActiveSpan).to.toHaveBeenCalledTimes(2);
    expect(mockSpanSetAttribute).to.toHaveBeenCalledWith('http.route', 'getPrefecture');
    expect(mockSpanSetAttribute).to.toHaveBeenCalledWith(BUGTRACK_SEGMENT_NAME_SOURCE, 'route');
  });

  // `@bugtrack/node`'s HTTP spans only carry `url.path`, so gating on `http.target` alone silently
  // skipped the rename.
  it('sets a server action name on the active span when the path is on `url.path`', async () => {
    const span = new BugTrackCore.BugTrackSpan({
      attributes: {
        'url.path': '/_server',
        [BUGTRACK_OP]: 'http.server',
      },
    });
    mockGetActiveSpan.mockReturnValue(span);
    const mockSpanSetAttribute = vi.spyOn(span, 'setAttribute');

    const getPrefecture = async function load() {
      return withServerActionInstrumentation('getPrefecture', () => {
        return { prefecture: 'Kagoshima' };
      });
    };

    await getPrefecture();

    expect(mockSpanSetAttribute).to.toHaveBeenCalledWith('http.route', 'getPrefecture');
    expect(mockSpanSetAttribute).to.toHaveBeenCalledWith(BUGTRACK_SEGMENT_NAME_SOURCE, 'route');
  });

  it('sets a server action name on the root span when the active span is a nested handler span', async () => {
    const rootSpan = new BugTrackCore.BugTrackSpan({
      attributes: {
        'url.path': '/_server',
        [BUGTRACK_OP]: 'http.server',
      },
    });
    const handlerSpan = new BugTrackCore.BugTrackSpan({
      attributes: {
        [BUGTRACK_OP]: 'handler',
      },
    });
    BugTrackCore.addChildSpanToSpan(rootSpan, handlerSpan);
    mockGetActiveSpan.mockReturnValue(handlerSpan);
    const mockRootSpanSetAttribute = vi.spyOn(rootSpan, 'setAttribute');

    await serverActionGetPrefecture();

    expect(mockRootSpanSetAttribute).toHaveBeenCalledWith('http.route', 'getPrefecture');
    expect(mockRootSpanSetAttribute).toHaveBeenCalledWith(BUGTRACK_SEGMENT_NAME_SOURCE, 'route');
  });

  it('does not set a server action name if the active span had a non `/_server` `url.path`', async () => {
    const span = new BugTrackCore.BugTrackSpan();
    span.setAttribute('url.path', '/users/5');
    mockGetActiveSpan.mockReturnValue(span);
    const mockSpanSetAttribute = vi.spyOn(span, 'setAttribute');

    const getPrefecture = async function load() {
      return withServerActionInstrumentation('getPrefecture', () => {
        return { prefecture: 'Kagoshima' };
      });
    };

    await getPrefecture();

    expect(mockSpanSetAttribute).not.toHaveBeenCalledWith('http.route', 'getPrefecture');
  });

  it('does not set a server action name if the active span had a non `/_server` target', async () => {
    const span = new BugTrackCore.BugTrackSpan();
    span.setAttribute('http.target', '/users/5');
    mockGetActiveSpan.mockReturnValue(span);
    const mockSpanSetAttribute = vi.spyOn(span, 'setAttribute');

    const getPrefecture = async function load() {
      return withServerActionInstrumentation('getPrefecture', () => {
        return { prefecture: 'Kagoshima' };
      });
    };

    await getPrefecture();

    expect(mockGetActiveSpan).to.toHaveBeenCalledTimes(1);
    expect(mockSpanSetAttribute).not.toHaveBeenCalled();
  });
});
