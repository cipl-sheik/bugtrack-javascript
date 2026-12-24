import * as bundlerPlugins from '@bugtrack/bundler-plugins/webpack';
import { describe, expect, it } from 'vitest';
import * as plugin from '../src/index';

describe('@bugtrack/webpack-plugin', () => {
  it('re-exports @bugtrack/bundler-plugins/webpack', () => {
    expect(plugin.bugtrackWebpackPlugin).toBe(bundlerPlugins.bugtrackWebpackPlugin);
    expect(Object.keys(plugin).sort()).toEqual(Object.keys(bundlerPlugins).sort());
  });

  it('re-exports the plugin from ./webpack5', async () => {
    const webpack5 = await import('../src/webpack5');
    expect(webpack5.bugtrackWebpackPlugin).toBe(bundlerPlugins.bugtrackWebpackPlugin);
  });
});
