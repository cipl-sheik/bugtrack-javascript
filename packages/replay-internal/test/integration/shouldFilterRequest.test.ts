/**
 * @vitest-environment jsdom
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shouldFilterRequest } from '../../src/util/shouldFilterRequest';
import { mockSdk } from '../index';

describe('Integration | shouldFilterRequest', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('should not filter requests from non-BugTrack ingest URLs', async () => {
    const { replay } = await mockSdk();

    expect(shouldFilterRequest(replay, 'https://example.com/foo')).toBe(false);
  });

  it('should filter requests for BugTrack ingest URLs', async () => {
    const { replay } = await mockSdk();

    expect(shouldFilterRequest(replay, 'https://03031aa.ingest.f00.f00/api/129312/?bugtrack_key=123')).toBe(true);
  });
});
