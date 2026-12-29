import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const depsDir = path.join(root, '.deps');
const packagePath = path.join(root, 'package.json');
const original = fs.readFileSync(packagePath, 'utf8');
const pkg = JSON.parse(original);

// `@bugtrack/angular` is packed from its ng-packagr output, which has its own package.json.
const workspaceDirs = {
  '@bugtrack/angular': 'angular/build',
  '@bugtrack/browser': 'browser',
  '@bugtrack/browser-utils': 'browser-utils',
  '@bugtrack/conventions': 'conventions',
  '@bugtrack/core': 'core',
  '@bugtrack/feedback': 'feedback',
  '@bugtrack/replay': 'replay-internal',
  '@bugtrack/replay-canvas': 'replay-canvas',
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
  const packDir = path.join(root, '..', dir);
  // Relative destination: `shell: true` does not quote arguments, and the repo path may contain spaces.
  run('pnpm', ['pack', '--pack-destination', path.relative(packDir, depsDir).replaceAll('\\', '/')], packDir);
}

// The Angular peers are the app's own; leave them out of the bundle.
run('npm', ['install', '--no-audit', '--no-fund', '--legacy-peer-deps'], root);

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
