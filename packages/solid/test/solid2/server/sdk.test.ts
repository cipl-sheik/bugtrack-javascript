import * as BugTrackNode from '@bugtrack/node';
import { SDK_VERSION } from '@bugtrack/node';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { init } from '../../../src/solid2/server';

const nodeInit = vi.spyOn(BugTrackNode, 'init').mockReturnValue(undefined);
const addServerTimingTraceHeader = vi.spyOn(BugTrackNode, 'addServerTimingTraceHeader').mockImplementation(() => {});

describe('init (server)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sets the SDK metadata', () => {
    init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

    expect(nodeInit).toHaveBeenCalledTimes(1);
    expect(nodeInit).toHaveBeenLastCalledWith(
      expect.objectContaining({
        _metadata: {
          sdk: {
            name: 'bugtrack.javascript.solid',
            packages: [
              { name: 'npm:@bugtrack/solid', version: SDK_VERSION },
              { name: 'npm:@bugtrack/node', version: SDK_VERSION },
            ],
            version: SDK_VERSION,
          },
        },
      }),
    );
  });

  it('adds solidServerErrorsIntegration to the default integrations', () => {
    init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

    expect(nodeInit).toHaveBeenLastCalledWith(
      expect.objectContaining({
        defaultIntegrations: expect.arrayContaining([expect.objectContaining({ name: 'SolidServerErrors' })]),
      }),
    );
  });

  it('sends the trace to the browser in a Server-Timing header', () => {
    const client = {} as BugTrackNode.NodeClient;
    nodeInit.mockReturnValueOnce(client);

    init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

    expect(addServerTimingTraceHeader).toHaveBeenCalledWith(client);
  });

  it('does not add the Server-Timing header without a client', () => {
    init({});

    expect(addServerTimingTraceHeader).not.toHaveBeenCalled();
  });
});
