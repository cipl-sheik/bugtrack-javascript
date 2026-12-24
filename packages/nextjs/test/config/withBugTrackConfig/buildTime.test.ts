import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { setUpBuildTimeVariables } from '../../../src/config/withBugTrackConfig/buildTime';

const tmpDirs: string[] = [];

function makeProject(files: string[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bugtrack-nextjs-build-time-'));
  tmpDirs.push(dir);
  for (const file of files) {
    const absolute = path.join(dir, file);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, '');
  }
  return dir;
}

afterEach(() => {
  for (const dir of tmpDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('setUpBuildTimeVariables', () => {
  describe('_bugtrackHasPagesRouter', () => {
    it('is set to "false" for a project that only has App Router pages', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx', 'pages/api/hello.ts']));

      expect(nextConfig).toEqual({ env: expect.objectContaining({ _bugtrackHasPagesRouter: 'false' }) });
    });

    it('is left unset for a project with Pages Router pages', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx', 'pages/index.tsx']));

      expect(nextConfig).toEqual({ env: expect.not.objectContaining({ _bugtrackHasPagesRouter: expect.anything() }) });
    });

    it('is left unset when the project layout cannot be determined', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['package.json']));

      expect(nextConfig).toEqual({ env: expect.not.objectContaining({ _bugtrackHasPagesRouter: expect.anything() }) });
    });

    it('does not override a value the user set themselves', () => {
      const nextConfig = { env: { _bugtrackHasPagesRouter: 'true' } };

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig.env._bugtrackHasPagesRouter).toBe('true');
    });
  });

  describe('_bugtrackTracing', () => {
    it('is set to "false" with `excludeTracing`', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(
        nextConfig,
        { bundleSizeOptimizations: { excludeTracing: true } },
        undefined,
        makeProject(['app/page.tsx']),
      );

      expect(nextConfig).toEqual({ env: expect.objectContaining({ _bugtrackTracing: 'false' }) });
    });

    it('is set to "false" when the user defines `__BUGTRACK_TRACING__` as `false` themselves', () => {
      const nextConfig = { compiler: { define: { __BUGTRACK_TRACING__: false } } };

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual(
        expect.objectContaining({ env: expect.objectContaining({ _bugtrackTracing: 'false' }) }),
      );
    });

    it('is left unset by default', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({ env: expect.not.objectContaining({ _bugtrackTracing: expect.anything() }) });
    });

    it('is set to "false" when tracing is only excluded from the client', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(
        nextConfig,
        { bundleSizeOptimizations: { excludeTracing: { client: true } } },
        undefined,
        makeProject(['app/page.tsx']),
      );

      expect(nextConfig).toEqual({ env: expect.objectContaining({ _bugtrackTracing: 'false' }) });
    });

    it('is left unset when tracing is only excluded from the server', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(
        nextConfig,
        { bundleSizeOptimizations: { excludeTracing: { server: true } } },
        undefined,
        makeProject(['app/page.tsx']),
      );

      expect(nextConfig).toEqual({ env: expect.not.objectContaining({ _bugtrackTracing: expect.anything() }) });
    });
  });

  describe('_bugtrackDeterministicPrerenders', () => {
    it('is set to "true" with `deterministicPrerenders`', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, { deterministicPrerenders: true }, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({ env: expect.objectContaining({ _bugtrackDeterministicPrerenders: 'true' }) });
    });

    it('is left unset by default', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({
        env: expect.not.objectContaining({ _bugtrackDeterministicPrerenders: expect.anything() }),
      });
    });
  });

  describe('_bugtrackRelease', () => {
    it('is set by default', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, {}, 'my-release', makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({ env: expect.objectContaining({ _bugtrackRelease: 'my-release' }) });
    });

    it('is left out of the client bundles with `release.inject: false`', () => {
      const nextConfig = {};

      setUpBuildTimeVariables(nextConfig, { release: { inject: false } }, 'my-release', makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({ env: expect.not.objectContaining({ _bugtrackRelease: expect.anything() }) });
    });

    it('is set for a static export even with `release.inject: false`', () => {
      const nextConfig = { output: 'export' };

      setUpBuildTimeVariables(nextConfig, { release: { inject: false } }, 'my-release', makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({ output: 'export', env: expect.objectContaining({ _bugtrackRelease: 'my-release' }) });
    });
  });

  describe('tunnel route', () => {
    it('adds the tunnel path with the base path', () => {
      const nextConfig = { basePath: '/docs' };

      setUpBuildTimeVariables(nextConfig, { tunnelRoute: '/monitoring' }, undefined, makeProject(['app/page.tsx']));

      expect(nextConfig).toEqual({
        basePath: '/docs',
        env: expect.objectContaining({
          _bugtrackTunnelRoute: '/docs/monitoring',
        }),
      });
    });
  });
});

describe('_bugtrackCacheComponents', () => {
  it('is set when the Next.js config enables cacheComponents', () => {
    const config: NextConfigObject = { cacheComponents: true };
    setUpBuildTimeVariables(config, {}, undefined);
    expect(config.env?._bugtrackCacheComponents).toBe('true');
  });

  it('is left unset otherwise', () => {
    const config: NextConfigObject = {};
    setUpBuildTimeVariables(config, {}, undefined);
    expect(config.env?._bugtrackCacheComponents).toBeUndefined();
  });
});
