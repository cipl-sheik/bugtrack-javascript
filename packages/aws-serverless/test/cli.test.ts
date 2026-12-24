import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bin } from '../package.json';

const CLI = path.resolve(__dirname, '../bin/cli.mjs');

describe('cli --prune', () => {
  let projectDir: string;

  function writePackage(dir: string, name: string, dependencies: Record<string, string> = {}): void {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name, version: '1.0.0', dependencies }));
  }

  function installed(name: string): boolean {
    return fs.existsSync(path.join(projectDir, 'node_modules', name));
  }

  function setupProject(projectDependencies: Record<string, string>): void {
    const nodeModules = path.join(projectDir, 'node_modules');
    writePackage(projectDir, 'my-lambda', projectDependencies);
    writePackage(path.join(nodeModules, '@bugtrack/aws-serverless'), '@bugtrack/aws-serverless', { '@bugtrack/node': '*' });
    writePackage(path.join(nodeModules, '@bugtrack/node'), '@bugtrack/node', { '@bugtrack/bundler-plugins': '*' });
    writePackage(path.join(nodeModules, '@bugtrack/bundler-plugins'), '@bugtrack/bundler-plugins', {
      'only-tooling': '*',
      shared: '*',
    });
    writePackage(path.join(nodeModules, 'only-tooling'), 'only-tooling');
    writePackage(path.join(nodeModules, 'shared'), 'shared');
  }

  function run(...args: string[]): string {
    const { stdout, stderr } = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', cwd: projectDir });
    return stdout + stderr;
  }

  beforeEach(() => {
    projectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bugtrack-aws-serverless-cli-'));
  });

  afterEach(() => {
    fs.rmSync(projectDir, { recursive: true, force: true });
  });

  it('has a single bin target so that `npx @bugtrack/aws-serverless` can resolve it', () => {
    expect(Object.values(bin)).toEqual(['bin/cli.mjs']);
  });

  it('removes the build tooling and keeps packages that the project also needs', () => {
    setupProject({ '@bugtrack/aws-serverless': '*', shared: '*' });

    run('--prune');

    expect(installed('@bugtrack/bundler-plugins')).toBe(false);
    expect(installed('only-tooling')).toBe(false);
    expect(installed('shared')).toBe(true);
    expect(installed('@bugtrack/node')).toBe(true);
  });

  it('keeps the build tooling when the project depends on it', () => {
    setupProject({ '@bugtrack/aws-serverless': '*', '@bugtrack/bundler-plugins': '*' });

    expect(run('--prune')).toContain('Nothing to prune');

    expect(installed('@bugtrack/bundler-plugins')).toBe(true);
    expect(installed('only-tooling')).toBe(true);
  });

  it('does not delete with --dry-run', () => {
    setupProject({ '@bugtrack/aws-serverless': '*' });

    expect(run('--prune', '--dry-run')).toContain('@bugtrack/bundler-plugins@1.0.0');

    expect(installed('@bugtrack/bundler-plugins')).toBe(true);
  });

  it('removes the build tooling from a pnpm layout', () => {
    const pnpmDir = path.join(projectDir, 'node_modules', '.pnpm');
    const packages: Record<string, string[]> = {
      '@bugtrack/aws-serverless': ['@bugtrack/node'],
      '@bugtrack/node': ['@bugtrack/bundler-plugins'],
      '@bugtrack/bundler-plugins': ['only-tooling', 'shared'],
      'only-tooling': ['@tooling/types'],
      '@tooling/types': [],
      shared: [],
    };
    const storeDir = (name: string): string =>
      path.join(pnpmDir, `${name.replace('/', '+')}@1.0.0`, 'node_modules', name);
    const link = (target: string, linkPath: string): void => {
      fs.mkdirSync(path.dirname(linkPath), { recursive: true });
      fs.symlinkSync(target, linkPath, 'dir');
    };

    writePackage(projectDir, 'my-lambda', { '@bugtrack/aws-serverless': '*', shared: '*' });
    for (const [name, dependencies] of Object.entries(packages)) {
      writePackage(storeDir(name), name, Object.fromEntries(dependencies.map(dependency => [dependency, '*'])));
      for (const dependency of dependencies) {
        link(
          storeDir(dependency),
          path.join(storeDir(name), '..'.repeat(name.split('/').length - 1), '..', dependency),
        );
      }
      link(storeDir(name), path.join(pnpmDir, 'node_modules', name));
    }
    link(storeDir('@bugtrack/aws-serverless'), path.join(projectDir, 'node_modules', '@bugtrack/aws-serverless'));
    link(storeDir('shared'), path.join(projectDir, 'node_modules', 'shared'));

    expect(run('--prune')).toContain('Removed 3 packages');

    expect(fs.readdirSync(pnpmDir).sort()).toEqual([
      '@bugtrack+aws-serverless@1.0.0',
      '@bugtrack+node@1.0.0',
      'node_modules',
      'shared@1.0.0',
    ]);
    expect(fs.readdirSync(path.join(pnpmDir, 'node_modules')).sort()).toEqual(['@bugtrack', 'shared']);
  });
});
