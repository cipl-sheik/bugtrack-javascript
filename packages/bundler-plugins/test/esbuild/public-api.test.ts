import { bugtrackEsbuildPlugin } from '../../src/esbuild';
import type { Plugin } from 'esbuild';
import { describe, it, expect, test } from 'vitest';

test('Esbuild plugin should exist', () => {
  expect(bugtrackEsbuildPlugin).toBeDefined();
  expect(typeof bugtrackEsbuildPlugin).toBe('function');
});

describe('bugtrackEsbuildPlugin', () => {
  it('returns an esbuild plugin', () => {
    const plugin = bugtrackEsbuildPlugin({
      authToken: 'test-token',
      org: 'test-org',
      project: 'test-project',
    }) as Plugin;

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    expect(plugin).toEqual({ name: 'bugtrack-esbuild-plugin', setup: expect.any(Function) });
  });
});
