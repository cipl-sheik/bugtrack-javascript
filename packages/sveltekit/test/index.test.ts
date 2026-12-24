import { describe, expect, it } from 'vitest';
import * as BugTrackClient from '../src/client';
import * as BugTrackServer from '../src/server';

describe('SvelteKit SDK', () => {
  // This is a place holder test at best to satisfy the test runner
  it('exports client and server SDKs', () => {
    expect(BugTrackClient).toBeDefined();
    expect(BugTrackServer).toBeDefined();
    expect(BugTrackClient.init).toBeDefined();
    expect(BugTrackServer.init).toBeDefined();
  });
});
