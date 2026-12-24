import { bugtrackWebpackPlugin as nodeWebpackPlugin } from '@bugtrack/node/webpack';
import { describe, expect, it } from 'vitest';
import { bugtrackWebpackPlugin } from '../src/bundler-plugin/webpack';

describe('@bugtrack/nestjs bundler plugin', () => {
  it('re-exports the @bugtrack/node webpack plugin', () => {
    expect(bugtrackWebpackPlugin).toBe(nodeWebpackPlugin);
  });
});
