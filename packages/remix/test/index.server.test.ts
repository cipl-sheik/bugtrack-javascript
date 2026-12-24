import { getMainCarrier } from '@bugtrack/core';
import * as BugTrackNode from '@bugtrack/node';
import { afterEach, describe, expect, it, type Mock, vi } from 'vitest';
import { init } from '../src/index.server';

vi.mock('@bugtrack/node', { spy: true });

const nodeInit = BugTrackNode.init as Mock;

describe('Server init()', () => {
  afterEach(() => {
    vi.clearAllMocks();

    getMainCarrier().__BUGTRACK__ = undefined;
  });

  it('inits the Node SDK', () => {
    expect(nodeInit).toHaveBeenCalledTimes(0);
    init({});
    expect(nodeInit).toHaveBeenCalledTimes(1);
    expect(nodeInit).toHaveBeenLastCalledWith(
      expect.objectContaining({
        _metadata: {
          optionsSetByUser: [],
          sdk: {
            name: 'bugtrack.javascript.remix',
            version: expect.any(String),
            packages: [
              {
                name: 'npm:@bugtrack/remix',
                version: expect.any(String),
              },
              {
                name: 'npm:@bugtrack/node',
                version: expect.any(String),
              },
            ],
          },
        },
      }),
    );
  });

  it("doesn't reinitialize the node SDK if already initialized", () => {
    expect(nodeInit).toHaveBeenCalledTimes(0);
    init({});
    expect(nodeInit).toHaveBeenCalledTimes(1);
    init({});
    expect(nodeInit).toHaveBeenCalledTimes(1);
  });

  it('returns the existing client if already initialized', () => {
    const first = init({});
    const second = init({});

    expect(first).toBeDefined();
    expect(second).toBe(first);
  });

  it('initializes again after the existing client is closed', async () => {
    const first = init({});
    await first?.close();
    const second = init({});

    expect(nodeInit).toHaveBeenCalledTimes(2);
    expect(second).toBeDefined();
    expect(second).not.toBe(first);
  });

  it('returns client from init', () => {
    expect(init({})).not.toBeUndefined();
  });

  it.each([
    { value: 'false', defaultIntegrations: false as const },
    { value: 'an empty array', defaultIntegrations: [] },
  ])('disables default integrations when set to $value', ({ defaultIntegrations }) => {
    const client = init({ defaultIntegrations });

    expect(client?.getOptions().integrations.map(integration => integration.name)).toEqual(['SpanStreaming']);
  });

  it('replaces default integrations with a custom array', () => {
    const integration = { name: 'CustomIntegration' };

    const client = init({ defaultIntegrations: [integration] });

    expect(client?.getOptions().integrations.map(integration => integration.name)).toEqual([
      'CustomIntegration',
      'SpanStreaming',
    ]);
  });
});
