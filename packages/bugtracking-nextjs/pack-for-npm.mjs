import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const depsDir = path.join(root, '.deps');
const nodeModules = path.join(root, 'node_modules');
const packagePath = path.join(root, 'package.json');
const original = fs.readFileSync(packagePath, 'utf8');
const pkg = JSON.parse(original);

const workspaceDirs = {
  '@bugtrack/browser': 'browser',
  '@bugtrack/browser-utils': 'browser-utils',
  '@bugtrack/bundler-plugins': 'bundler-plugins',
  '@bugtrack/cloudflare': 'cloudflare',
  '@bugtrack/conventions': 'conventions',
  '@bugtrack/core': 'core',
  '@bugtrack/feedback': 'feedback',
  '@bugtrack/nextjs': 'nextjs',
  '@bugtrack/node': 'node',
  '@bugtrack/opentelemetry': 'opentelemetry',
  '@bugtrack/react': 'react',
  '@bugtrack/replay': 'replay-internal',
  '@bugtrack/replay-canvas': 'replay-canvas',
  '@bugtrack/server-runtime-injection': 'server-runtime-injection',
  '@bugtrack/server-utils': 'server-utils',
  '@bugtrack/vercel-edge': 'vercel-edge',
  bugtrack: 'cli',
};

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell: true });
  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
}

fs.rmSync(depsDir, { recursive: true, force: true });
fs.mkdirSync(depsDir);

for (const dir of Object.values(workspaceDirs)) {
  // Relative destination: `shell: true` does not quote arguments, and the repo path may contain spaces.
  run('pnpm', ['pack', '--pack-destination', '../bugtracking-nextjs/.deps'], path.join(root, '..', dir));
}

run('npm', ['install', '--no-audit', '--no-fund', '--legacy-peer-deps'], root);

// Third-party dependencies are installed from npm on the user's machine instead of bundled: `oxc-parser` comes with a
// native binary for each platform, and a bundled copy would only have the one for this machine.
const bundled = new Set(pkg.bundleDependencies);
for (const entry of fs.readdirSync(nodeModules)) {
  if (entry.startsWith('@')) {
    for (const scoped of fs.readdirSync(path.join(nodeModules, entry))) {
      if (!bundled.has(`${entry}/${scoped}`)) {
        fs.rmSync(path.join(nodeModules, entry, scoped), { recursive: true, force: true });
      }
    }
  } else if (!bundled.has(entry)) {
    fs.rmSync(path.join(nodeModules, entry), { recursive: true, force: true });
  }
}
for (const name of bundled) {
  fs.rmSync(path.join(nodeModules, name, 'node_modules'), { recursive: true, force: true });
}

try {
  for (const [name, dir] of Object.entries(workspaceDirs)) {
    const depPkg = JSON.parse(fs.readFileSync(path.join(root, '..', dir, 'package.json'), 'utf8'));
    pkg.dependencies[name] = depPkg.version;
  }

  fs.writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);
  run('npm', ['pack'], root);
} finally {
  fs.writeFileSync(packagePath, original);
}
