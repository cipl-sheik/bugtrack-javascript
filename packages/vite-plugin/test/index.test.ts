import * as bundlerPlugins from '@bugtrack/bundler-plugins/vite';
import { describe, expect, it } from 'vitest';
import * as plugin from '../src/index';

describe('@bugtrack/vite-plugin', () => {
  it('re-exports @bugtrack/bundler-plugins/vite', () => {
    expect(plugin.bugtrackVitePlugin).toBe(bundlerPlugins.bugtrackVitePlugin);
    expect(Object.keys(plugin).sort()).toEqual(Object.keys(bundlerPlugins).sort());
  });
});
