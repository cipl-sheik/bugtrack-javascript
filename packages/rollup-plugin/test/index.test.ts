import * as bundlerPlugins from '@bugtrack/bundler-plugins/rollup';
import { describe, expect, it } from 'vitest';
import * as plugin from '../src/index';

describe('@bugtrack/rollup-plugin', () => {
  it('re-exports @bugtrack/bundler-plugins/rollup', () => {
    expect(plugin.bugtrackRollupPlugin).toBe(bundlerPlugins.bugtrackRollupPlugin);
    expect(Object.keys(plugin).sort()).toEqual(Object.keys(bundlerPlugins).sort());
  });
});
