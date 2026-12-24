import * as BugTrackCore from '@bugtrack/core';
import * as BugTrackReact from '@bugtrack/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bugtrackOnError } from '../../src/client/bugtrackOnError';

const captureReactExceptionSpy = vi.spyOn(BugTrackReact, 'captureReactException').mockReturnValue('mock-event-id');
const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException').mockReturnValue('mock-event-id');

describe('bugtrackOnError', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('calls captureReactException when errorInfo is provided', () => {
    const error = new Error('test error');
    const errorInfo = { componentStack: '<TestComponent>\n<App>' };

    bugtrackOnError(error, {
      errorInfo,
    });

    expect(captureReactExceptionSpy).toHaveBeenCalledWith(error, errorInfo, {
      mechanism: { handled: false, type: 'auto.function.react_router.on_error' },
    });
    expect(captureExceptionSpy).not.toHaveBeenCalled();
  });

  it('calls captureException when errorInfo is undefined', () => {
    const error = new Error('loader error');

    bugtrackOnError(error, {});

    expect(captureExceptionSpy).toHaveBeenCalledWith(error, {
      mechanism: { handled: false, type: 'auto.function.react_router.on_error' },
    });
    expect(captureReactExceptionSpy).not.toHaveBeenCalled();
  });
});
