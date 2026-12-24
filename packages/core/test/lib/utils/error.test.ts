import { describe, expect, it } from 'vitest';
import { BugTrackError } from '../../../src/utils/error';

describe('BugTrackError', () => {
  it('is an Error with the given message', () => {
    const error = new BugTrackError('Invalid BugTrack Dsn: https://example.com');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('Invalid BugTrack Dsn: https://example.com');
  });

  it('defaults logLevel to warn', () => {
    const error = new BugTrackError('Invalid BugTrack Dsn: https://example.com');

    expect(error.logLevel).toBe('warn');
  });

  it('uses the given logLevel', () => {
    const error = new BugTrackError('Transport failed to send event', 'error');

    expect(error.logLevel).toBe('error');
  });
});
