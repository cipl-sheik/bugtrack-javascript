import * as BugTrackNode from '@bugtrack/node';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpIntegration as svelteKitHttpIntegration } from '../../../src/server/integrations/http';

describe('httpIntegration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls the original httpIntegration with incoming request span recording disabled', () => {
    const bugtrackNodeHttpIntegration = vi.spyOn(BugTrackNode, 'httpIntegration');
    svelteKitHttpIntegration({ breadcrumbs: false });

    expect(bugtrackNodeHttpIntegration).toHaveBeenCalledTimes(1);
    expect(bugtrackNodeHttpIntegration).toHaveBeenCalledWith({
      breadcrumbs: false, // leaves other options untouched
      disableIncomingRequestSpans: true,
    });
  });

  it('allows users to override incoming request span recording', () => {
    const bugtrackNodeHttpIntegration = vi.spyOn(BugTrackNode, 'httpIntegration');
    svelteKitHttpIntegration({ breadcrumbs: false, disableIncomingRequestSpans: false });

    expect(bugtrackNodeHttpIntegration).toHaveBeenCalledTimes(1);
    expect(bugtrackNodeHttpIntegration).toHaveBeenCalledWith({
      breadcrumbs: false,
      disableIncomingRequestSpans: false,
    });
  });
});
