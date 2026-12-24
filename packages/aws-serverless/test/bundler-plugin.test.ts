import { bugtrackEsbuildPlugin as nodeEsbuildPlugin } from '@bugtrack/node/esbuild';
import { describe, expect, it } from 'vitest';
import { bugtrackEsbuildPlugin } from '../src/bundler-plugin/esbuild';

describe('@bugtrack/aws-serverless bundler plugin', () => {
  it('re-exports the @bugtrack/node esbuild plugin', () => {
    expect(bugtrackEsbuildPlugin).toBe(nodeEsbuildPlugin);
  });
});
