import { afterEach, describe, expect, it, vi } from 'vitest';
import { showCodingAgentBuildHint } from '../../src/config/agentBuildHint';
import { withBugTrackConfig } from '../../src/config/withBugTrackConfig';

vi.mock('../../src/config/agentBuildHint', () => ({ showCodingAgentBuildHint: vi.fn() }));

describe('withBugTrackConfig()', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('points a coding agent to the setup checklist after a build', () => {
    withBugTrackConfig({}, { silent: true });

    expect(showCodingAgentBuildHint).toHaveBeenCalledWith(process.cwd());
  });
});
