import { beforeEach, describe, expect, test, vi } from 'vitest';
import { init } from '../src/sdk';

const mockInit = vi.fn();

vi.mock('@bugtrack/node', async () => {
  const original = await vi.importActual('@bugtrack/node');
  return {
    ...original,
    init: (options: unknown) => {
      mockInit(options);
    },
  };
});

describe('init()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('calls BugTrack.init with correct sdk info metadata', () => {
    init({});

    expect(mockInit).toBeCalledWith(
      expect.objectContaining({
        _metadata: {
          optionsSetByUser: [],
          sdk: {
            name: 'bugtrack.javascript.google-cloud-serverless',
            packages: [
              {
                name: 'npm:@bugtrack/google-cloud-serverless',
                version: expect.any(String),
              },
              {
                name: 'npm:@bugtrack/node',
                version: expect.any(String),
              },
            ],
            version: expect.any(String),
          },
        },
      }),
    );
  });
});
