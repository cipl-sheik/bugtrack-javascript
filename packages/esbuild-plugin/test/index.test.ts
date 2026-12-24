import * as bundlerPlugins from '@bugtrack/bundler-plugins/esbuild';
import { describe, expect, it } from 'vitest';
import * as plugin from '../src/index';

describe('@bugtrack/esbuild-plugin', () => {
  it('re-exports @bugtrack/bundler-plugins/esbuild', () => {
    expect(plugin.bugtrackEsbuildPlugin).toBe(bundlerPlugins.bugtrackEsbuildPlugin);
    expect(Object.keys(plugin).sort()).toEqual(Object.keys(bundlerPlugins).sort());
  });

  it('re-exports the default export', () => {
    expect(plugin.default).toBe(bundlerPlugins.default);
  });
});
